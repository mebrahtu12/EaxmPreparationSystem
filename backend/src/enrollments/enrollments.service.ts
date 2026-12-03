import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { CreateEnrollmentDto } from './dto/create-enrollment.dto';

@Injectable()
export class EnrollmentsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, dto: CreateEnrollmentDto) {
    const { programId, academicYearId, semester, notificationsEnabled } = dto;

    // Check that the program exists.
    const program = await this.prisma.program.findUnique({
      where: { id: programId },
    });

    if (!program) {
      throw new NotFoundException('Program not found');
    }

    // Check that the academic year exists.
    const academicYear = await this.prisma.academicYear.findUnique({
      where: { id: academicYearId },
    });

    if (!academicYear) {
      throw new NotFoundException('Academic year not found');
    }

    // Check that the selected semester has assigned courses.
    const courseAssignments = await this.prisma.programCourse.count({
      where: {
        programId,
        academicYearId,
        semester,
      },
    });

    if (courseAssignments === 0) {
      throw new BadRequestException('No courses are assigned to this semester');
    }

    // Create or update the student's semester subscription.
    return this.prisma.courseEnrollment.upsert({
      where: {
        userId_programId_academicYearId_semester: {
          userId,
          programId,
          academicYearId,
          semester,
        },
      },
      update: {
        notificationsEnabled,
      },
      create: {
        userId,
        programId,
        academicYearId,
        semester,
        notificationsEnabled,
      },
    });
  }

  async findMyEnrollments(userId: number) {
    return this.prisma.courseEnrollment.findMany({
      where: { userId },
      include: {
        program: true,
        academicYear: true,
      },
      orderBy: {
        enrolledAt: 'desc',
      },
    });
  }

  async updateNotificationPreference(
    userId: number,
    id: string,
    notificationsEnabled: boolean,
  ) {
    const enrollment = await this.prisma.courseEnrollment.findFirst({
      where: {
        id,
        userId,
      },
    });

    if (!enrollment) {
      throw new NotFoundException('Enrollment not found');
    }

    return this.prisma.courseEnrollment.update({
      where: { id },
      data: { notificationsEnabled },
    });
  }
}
