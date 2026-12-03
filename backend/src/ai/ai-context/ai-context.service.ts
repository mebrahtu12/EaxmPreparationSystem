import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../../prisma/prisma.service';
import { MaterialTextService } from '../material-text/material-text.service';
import { AiContextType } from '../dto/ask-ai.dto';

@Injectable()
export class AiContextService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly materialTextService: MaterialTextService,
  ) {}

  private async verifyCourseAccess(
    userId: number,
    courseId: string,
  ): Promise<void> {
    const assignments = await this.prisma.programCourse.findMany({
      where: { courseId },
      select: {
        programId: true,
        academicYearId: true,
        semester: true,
      },
    });

    if (assignments.length === 0) {
      throw new ForbiddenException(
        'This course is not assigned to an academic program.',
      );
    }

    const enrollment = await this.prisma.courseEnrollment.findFirst({
      where: {
        userId,
        OR: assignments.map((assignment) => ({
          programId: assignment.programId,
          academicYearId: assignment.academicYearId,
          semester: assignment.semester,
        })),
      },
    });

    if (!enrollment) {
      throw new ForbiddenException('You are not enrolled in this course.');
    }
  }

  async getContext(
    userId: number,
    contextType: AiContextType,
    contextId: string,
  ): Promise<{ title: string; content: string }> {
    switch (contextType) {
      case AiContextType.COURSE:
        return this.getCourseContext(userId, contextId);

      case AiContextType.MATERIAL:
        return this.getMaterialContext(userId, contextId);

      case AiContextType.QUESTION:
        return this.getQuestionContext(userId, contextId);

      default:
        throw new NotFoundException('Unsupported study context.');
    }
  }

  private async getCourseContext(userId: number, courseId: string) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      include: {
        topics: {
          orderBy: { order: 'asc' },
        },
        materials: {
          select: {
            title: true,
            originalFileName: true,
          },
          orderBy: { createdAt: 'desc' },
        },
        questions: {
          select: {
            questionText: true,
            questionType: true,
            marks: true,
          },
          orderBy: { createdAt: 'desc' },
          take: 30,
        },
      },
    });

    if (!course) {
      throw new NotFoundException('Course not found.');
    }

    await this.verifyCourseAccess(userId, courseId);

    const content = `
Course: ${course.title}
Course code: ${course.code}

Topics:
${course.topics.map((topic) => `- ${topic.title}`).join('\n')}

Available study materials:
${course.materials.map((material) => `- ${material.title}`).join('\n')}

Practice questions:
${course.questions
  .map((question) => `- ${question.questionText} (${question.marks} marks)`)
  .join('\n')}
`;

    return {
      title: course.title,
      content,
    };
  }

  private async getMaterialContext(userId: number, materialId: string) {
    const material = await this.prisma.material.findUnique({
      where: { id: materialId },
      include: {
        course: true,
        topic: true,
      },
    });

    if (!material) {
      throw new NotFoundException('Study material not found.');
    }

    await this.verifyCourseAccess(userId, material.courseId);

    if (!material.originalFileName.toLowerCase().endsWith('.pdf')) {
      throw new NotFoundException('AI currently supports PDF materials only.');
    }

    const extractedText = await this.materialTextService.extractPdfText(
      material.fileUrl,
    );

    const content = `
Course: ${material.course.title}
Topic: ${material.topic?.title ?? 'General'}
Material title: ${material.title}

Extracted study material:

${extractedText}
`;

    return {
      title: material.title,
      content,
    };
  }

  private async getQuestionContext(userId: number, questionId: string) {
    const question = await this.prisma.question.findUnique({
      where: { id: questionId },
      include: {
        course: true,
        topic: true,
        options: {
          orderBy: { order: 'asc' },
        },
        answer: true,
      },
    });

    if (!question) {
      throw new NotFoundException('Question not found.');
    }

    await this.verifyCourseAccess(userId, question.courseId);

    const options = question.options
      .map(
        (option) =>
          `${option.order}. ${option.optionText}${
            option.isCorrect ? ' (Correct option)' : ''
          }`,
      )
      .join('\n');

    const content = `
Course: ${question.course.title}
Topic: ${question.topic?.title ?? 'General'}

Question:
${question.questionText}

Question type: ${question.questionType}
Marks: ${question.marks}

Options:
${options || 'No options provided.'}

Expected answer:
${question.answer?.expectedAnswer ?? 'Not provided.'}

Explanation:
${
  question.explanation ??
  question.answer?.explanation ??
  'No explanation provided.'
}
`;

    return {
      title: question.questionText,
      content,
    };
  }
}
