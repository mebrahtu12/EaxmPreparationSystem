import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { CreateTopicDto } from './dto/create-topic.dto';

@Injectable()
export class TopicsService {
  constructor(private prisma: PrismaService) {}

  // CREATE TOPIC
  async create(dto: CreateTopicDto) {
    const title = dto.title.trim();

    if (!title) {
      throw new BadRequestException('Topic title cannot be empty.');
    }

    const course = await this.prisma.course.findUnique({
      where: { id: dto.courseId },
    });

    if (!course) {
      throw new NotFoundException('Course not found.');
    }

    const existingTopic = await this.prisma.topic.findFirst({
      where: {
        courseId: dto.courseId,
        OR: [
          { title: { equals: title, mode: 'insensitive' } },
          { order: dto.order },
        ],
      },
    });

    if (existingTopic) {
      throw new ConflictException(
        'A topic with this title or order already exists in this course.',
      );
    }

    const topic = await this.prisma.topic.create({
      data: {
        courseId: dto.courseId,
        title,
        order: dto.order,
      },
      include: {
        course: true,
      },
    });

    return {
      message: 'Topic created successfully.',
      topic,
    };
  }

  // GET ALL TOPICS
  async findAll() {
    const topics = await this.prisma.topic.findMany({
      include: {
        course: true,
      },
      orderBy: [{ courseId: 'asc' }, { order: 'asc' }],
    });

    return {
      total: topics.length,
      topics,
    };
  }

  // GET TOPICS BY COURSE
  async findByCourse(courseId: string) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
    });

    if (!course) {
      throw new NotFoundException('Course not found.');
    }

    const topics = await this.prisma.topic.findMany({
      where: { courseId },
      orderBy: { order: 'asc' },
    });

    return {
      course: {
        id: course.id,
        title: course.title,
        code: course.code,
      },
      total: topics.length,
      topics,
    };
  }

  // GET ONE TOPIC
  async findOne(id: string) {
    const topic = await this.prisma.topic.findUnique({
      where: { id },
      include: {
        course: true,
      },
    });

    if (!topic) {
      throw new NotFoundException('Topic not found.');
    }

    return { topic };
  }

  // UPDATE TOPIC
  async update(id: string, dto: Partial<CreateTopicDto>) {
    const existingTopic = await this.prisma.topic.findUnique({
      where: { id },
    });

    if (!existingTopic) {
      throw new NotFoundException('Topic not found.');
    }

    const courseId = dto.courseId ?? existingTopic.courseId;
    const title = dto.title?.trim() ?? existingTopic.title;
    const order = dto.order ?? existingTopic.order;

    if (!title) {
      throw new BadRequestException('Topic title cannot be empty.');
    }

    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
    });

    if (!course) {
      throw new NotFoundException('Course not found.');
    }

    const duplicate = await this.prisma.topic.findFirst({
      where: {
        courseId,
        id: { not: id },
        OR: [{ title: { equals: title, mode: 'insensitive' } }, { order }],
      },
    });

    if (duplicate) {
      throw new ConflictException(
        'Another topic with this title or order already exists in this course.',
      );
    }

    const topic = await this.prisma.topic.update({
      where: { id },
      data: {
        courseId,
        title,
        order,
      },
      include: {
        course: true,
      },
    });

    return {
      message: 'Topic updated successfully.',
      topic,
    };
  }

  // DELETE TOPIC
  async remove(id: string) {
    const topic = await this.prisma.topic.findUnique({
      where: { id },
    });

    if (!topic) {
      throw new NotFoundException('Topic not found.');
    }

    await this.prisma.topic.delete({
      where: { id },
    });

    return {
      message: 'Topic deleted successfully.',
    };
  }
}
