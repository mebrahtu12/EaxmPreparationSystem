import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';

import pdfParse from 'pdf-parse';

@Injectable()
export class MaterialTextService {
  async extractPdfText(fileUrl: string): Promise<string> {
    try {
      const response = await fetch(fileUrl, {
        signal: AbortSignal.timeout(30000),
      });

      if (!response.ok) {
        throw new InternalServerErrorException(
          'Unable to download the study material.',
        );
      }

      const contentLength = Number(response.headers.get('content-length') ?? 0);

      if (contentLength > 20 * 1024 * 1024) {
        throw new BadRequestException(
          'The PDF is too large for AI processing.',
        );
      }

      const arrayBuffer = await response.arrayBuffer();

      if (arrayBuffer.byteLength > 20 * 1024 * 1024) {
        throw new BadRequestException(
          'The PDF is too large for AI processing.',
        );
      }

      const buffer = Buffer.from(arrayBuffer);

      const result = await pdfParse(buffer);

      const extractedText = result.text.replace(/\s+/g, ' ').trim();

      if (!extractedText) {
        throw new BadRequestException(
          'No readable text was found in this PDF. It may be a scanned document.',
        );
      }

      return extractedText.slice(0, 20000);
    } catch (error) {
      if (
        error instanceof BadRequestException ||
        error instanceof InternalServerErrorException
      ) {
        throw error;
      }

      console.error('PDF extraction error:', error);

      throw new InternalServerErrorException(
        'Could not extract text from this study material.',
      );
    }
  }
}
