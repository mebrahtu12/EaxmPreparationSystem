import { Injectable, InternalServerErrorException } from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';
import { extname } from 'path';

@Injectable()
export class CloudinaryService {
  constructor(private readonly configService: ConfigService) {
    cloudinary.config({
      cloud_name: this.configService.get<string>('CLOUDINARY_CLOUD_NAME'),
      api_key: this.configService.get<string>('CLOUDINARY_API_KEY'),
      api_secret: this.configService.get<string>('CLOUDINARY_API_SECRET'),
    });
  }

  async uploadImage(file: Express.Multer.File): Promise<string> {
    if (!file?.buffer) {
      throw new InternalServerErrorException('Image file is missing.');
    }

    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: 'uniexam/departments',
          resource_type: 'image',
        },
        (error, result) => {
          if (error || !result) {
            // Log the actual Cloudinary error in the backend terminal.
            console.error('Cloudinary upload error:', error);

            reject(
              new InternalServerErrorException(
                'Image upload to Cloudinary failed.',
              ),
            );
            return;
          }

          resolve(result.secure_url);
        },
      );

      uploadStream.end(file.buffer);
    });
  }

  async uploadMaterial(
    file: Express.Multer.File,
  ): Promise<{ fileUrl: string; storageKey: string }> {
    if (!file?.buffer) {
      throw new InternalServerErrorException('Material file is missing.');
    }

    const extension: string = extname(file.originalname).toLowerCase();

    // PDFs use image resource type.
    // PowerPoint files use raw resource type.
    const resourceType = extension === '.pdf' ? 'image' : 'raw';

    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: 'uniexam/materials',
          resource_type: resourceType,
          use_filename: true,
          unique_filename: true,

          ...(resourceType === 'raw'
            ? { filename_override: file.originalname }
            : {}),
        },
        (error, result) => {
          if (error || !result) {
            console.error('Cloudinary material upload error:', error);

            reject(
              new InternalServerErrorException(
                'Material upload to Cloudinary failed.',
              ),
            );
            return;
          }

          console.log('Uploaded material:', {
            resourceType: result.resource_type,
            format: result.format,
            url: result.secure_url,
            publicId: result.public_id,
          });

          resolve({
            fileUrl: result.secure_url,
            storageKey: result.public_id,
          });
        },
      );

      uploadStream.end(file.buffer);
    });
  }
}
