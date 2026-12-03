import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';

import { CreateQuestionDto, QuestionType } from './dto/create-question.dto';

import { UpdateQuestionDto } from './dto/update-question.dto';

@Injectable()
export class QuestionsService {
  constructor(private readonly prisma: PrismaService) {}

  private validateQuestionData(dto: CreateQuestionDto) {
    if (dto.questionType === QuestionType.MCQ) {
      if (!dto.options || dto.options.length < 2) {
        throw new BadRequestException(
          'MCQ questions must have at least two options.',
        );
      }

      const correctOptions = dto.options.filter((option) => option.isCorrect);

      if (correctOptions.length !== 1) {
        throw new BadRequestException(
          'MCQ questions must have exactly one correct option.',
        );
      }

      const orders = dto.options.map((option) => option.order);

      if (new Set(orders).size !== orders.length) {
        throw new BadRequestException('Option order numbers must be unique.');
      }
    }

    if (dto.questionType === QuestionType.TRUE_FALSE) {
      if (typeof dto.correctBoolean !== 'boolean') {
        throw new BadRequestException(
          'Please provide the correct True or False answer.',
        );
      }
    }

    if (dto.questionType === QuestionType.SHORT_ANSWER) {
      if (!dto.expectedAnswer?.trim()) {
        throw new BadRequestException('Please provide the expected answer.');
      }
    }
  }

  async create(dto: CreateQuestionDto) {
    this.validateQuestionData(dto);

    const course = await this.prisma.course.findUnique({
      where: { id: dto.courseId },
    });

    if (!course) {
      throw new NotFoundException('Course not found.');
    }

    if (dto.topicId) {
      const topic = await this.prisma.topic.findFirst({
        where: {
          id: dto.topicId,
          courseId: dto.courseId,
        },
      });

      if (!topic) {
        throw new BadRequestException(
          'The selected topic does not belong to this course.',
        );
      }
    }

    const { options, correctBoolean, expectedAnswer, ...questionData } = dto;

    return this.prisma.question.create({
      data: {
        ...questionData,

        options:
          dto.questionType === QuestionType.MCQ
            ? {
                create: options!.map((option) => ({
                  optionText: option.optionText,
                  order: option.order,
                  isCorrect: option.isCorrect,
                })),
              }
            : undefined,

        answer:
          dto.questionType === QuestionType.TRUE_FALSE
            ? {
                create: {
                  correctBoolean,
                },
              }
            : dto.questionType === QuestionType.SHORT_ANSWER
              ? {
                  create: {
                    expectedAnswer,
                  },
                }
              : undefined,
      },
      include: {
        course: true,
        topic: true,
        options: {
          orderBy: { order: 'asc' },
        },
        answer: true,
      },
    });
  }

  async findAll() {
    const questions = await this.prisma.question.findMany({
      include: {
        course: true,
        topic: true,
        options: {
          orderBy: { order: 'asc' },
        },
        answer: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return {
      total: questions.length,
      questions,
    };
  }

  async findByCourse(courseId: string) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
    });

    if (!course) {
      throw new NotFoundException('Course not found.');
    }

    const questions = await this.prisma.question.findMany({
      where: { courseId },
      include: {
        course: true,
        topic: true,
        options: {
          orderBy: { order: 'asc' },
        },
        answer: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return {
      course,
      total: questions.length,
      questions,
    };
  }

  async findOne(id: string) {
    const question = await this.prisma.question.findUnique({
      where: { id },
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

    return question;
  }

  async update(id: string, dto: UpdateQuestionDto) {
    const existingQuestion = await this.findOne(id);

    if (dto.topicId) {
      const topic = await this.prisma.topic.findFirst({
        where: {
          id: dto.topicId,
          courseId: existingQuestion.courseId,
        },
      });

      if (!topic) {
        throw new BadRequestException(
          'The selected topic does not belong to this course.',
        );
      }
    }

    const { options, correctBoolean, expectedAnswer, ...questionData } = dto;

    return this.prisma.$transaction(async (tx) => {
      if (options) {
        if (existingQuestion.questionType !== 'MCQ') {
          throw new BadRequestException(
            'Options can only be updated for MCQ questions.',
          );
        }

        if (
          options.length < 2 ||
          options.filter((option) => option.isCorrect).length !== 1
        ) {
          throw new BadRequestException(
            'MCQ questions need at least two options and exactly one correct option.',
          );
        }

        await tx.questionOption.deleteMany({
          where: { questionId: id },
        });

        await tx.questionOption.createMany({
          data: options.map((option) => ({
            questionId: id,
            optionText: option.optionText,
            order: option.order,
            isCorrect: option.isCorrect,
          })),
        });
      }

      if (typeof correctBoolean === 'boolean' || expectedAnswer !== undefined) {
        await tx.questionAnswer.upsert({
          where: { questionId: id },
          create: {
            questionId: id,
            correctBoolean,
            expectedAnswer,
          },
          update: {
            ...(correctBoolean !== undefined && { correctBoolean }),
            ...(expectedAnswer !== undefined && { expectedAnswer }),
          },
        });
      }

      await tx.question.update({
        where: { id },
        data: questionData,
      });

      return tx.question.findUnique({
        where: { id },
        include: {
          course: true,
          topic: true,
          options: {
            orderBy: { order: 'asc' },
          },
          answer: true,
        },
      });
    });
  }

  async remove(id: string) {
    await this.findOne(id);

    await this.prisma.question.delete({
      where: { id },
    });

    return {
      message: 'Question deleted successfully.',
    };
  }
}
