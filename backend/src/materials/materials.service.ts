import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { NotificationType } from '../../generated/prisma/client';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { MaterialsDto } from './dto/materials.dto';
import { NotificationsService } from '../notifications/notifications.service';
import { extname } from 'path';

@Injectable()
export class MaterialsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cloudinaryService: CloudinaryService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async create(dto: MaterialsDto, file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('Please upload a PDF file.');
    }

    const allowedFileTypes: Record<string, string> = {
      '.pdf': 'application/pdf',
      '.ppt': 'application/vnd.ms-powerpoint',
      '.pptx':
        'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    };

    const extension = extname(file.originalname).toLowerCase();

    if (
      !allowedFileTypes[extension] ||
      file.mimetype !== allowedFileTypes[extension]
    ) {
      throw new BadRequestException(
        'Only PDF, PPT, and PPTX files are allowed.',
      );
    }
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

    const uploadedFile = await this.cloudinaryService.uploadMaterial(file);

    const material = await this.prisma.material.create({
      data: {
        courseId: dto.courseId,
        topicId: dto.topicId || null,
        title: dto.title,
        originalFileName: file.originalname,
        fileUrl: uploadedFile.fileUrl,
        storageKey: uploadedFile.storageKey,
      },
      include: {
        course: true,
        topic: true,
      },
    });

    await this.notificationsService.createForCourseStudents(
      material.courseId,
      NotificationType.MATERIAL,
      'New study material',
      `${material.title} is now available.`,
      material.id,
    );
    return material;
  }

  async findAll() {
    const materials = await this.prisma.material.findMany({
      include: {
        course: true,
        topic: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return {
      total: materials.length,
      materials,
    };
  }

  async findByCourse(courseId: string) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
    });

    if (!course) {
      throw new NotFoundException('Course not found.');
    }

    const materials = await this.prisma.material.findMany({
      where: { courseId },
      include: {
        course: true,
        topic: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return {
      course,
      total: materials.length,
      materials,
    };
  }

  async findOne(id: string) {
    const material = await this.prisma.material.findUnique({
      where: { id },
      include: {
        course: true,
        topic: true,
      },
    });

    if (!material) {
      throw new NotFoundException('Material not found.');
    }

    return material;
  }

  async update(id: string, data: { title?: string; topicId?: string | null }) {
    const material = await this.findOne(id);

    if (data.topicId) {
      const topic = await this.prisma.topic.findFirst({
        where: {
          id: data.topicId,
          courseId: material.courseId,
        },
      });

      if (!topic) {
        throw new BadRequestException(
          'The selected topic does not belong to this course.',
        );
      }
    }

    return this.prisma.material.update({
      where: { id },
      data,
      include: {
        course: true,
        topic: true,
      },
    });
  }

  async remove(id: string) {
    const material = await this.findOne(id);

    await this.prisma.material.delete({
      where: { id },
    });

    return {
      message: 'Material deleted successfully.',
      materialId: material.id,
    };
  }
}
