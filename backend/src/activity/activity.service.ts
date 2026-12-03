import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { ExamType, Semester } from '../../generated/prisma/client';
import { SaveExamScheduleDto } from './dto/save-exam-schedule.dto';

@Injectable()
export class ActivityService {
  constructor(private readonly prisma: PrismaService) {}

  private async getEnrollment(enrollmentId: string, userId: number) {
    const enrollment = await this.prisma.courseEnrollment.findFirst({
      where: {
        id: enrollmentId,
        userId,
      },
    });

    if (!enrollment) {
      throw new NotFoundException('Enrollment not found.');
    }

    return enrollment;
  }

  // Load enrollments, assigned courses, and exam schedules.
  async getActivity(userId: number) {
    const enrollments = await this.prisma.courseEnrollment.findMany({
      where: { userId },
    });

    // Automatically initialize ActivityCourse records for assigned courses.
    for (const enrollment of enrollments) {
      const assignments = await this.prisma.programCourse.findMany({
        where: {
          programId: enrollment.programId,
          academicYearId: enrollment.academicYearId,
          semester: enrollment.semester,
        },
        select: {
          courseId: true,
        },
      });

      if (assignments.length > 0) {
        await this.prisma.activityCourse.createMany({
          data: assignments.map((assignment) => ({
            enrollmentId: enrollment.id,
            courseId: assignment.courseId,
          })),
          skipDuplicates: true,
        });
      }
    }

    return this.prisma.courseEnrollment.findMany({
      where: { userId },
      include: {
        program: {
          include: {
            department: true,
          },
        },
        academicYear: true,
        examSchedules: true,
        activityCourses: {
          include: {
            course: true,
          },
          orderBy: {
            createdAt: 'asc',
          },
        },
      },
      orderBy: {
        enrolledAt: 'desc',
      },
    });
  }

  // Verify that a course belongs to this enrollment.
  private async validateCourseAssignment(
    enrollmentId: string,
    courseId: string,
    enrollment: {
      programId: string;
      academicYearId: string;
      semester: Semester;
    },
  ) {
    const assignment = await this.prisma.programCourse.findFirst({
      where: {
        programId: enrollment.programId,
        academicYearId: enrollment.academicYearId,
        semester: enrollment.semester,
        courseId,
      },
    });

    if (!assignment) {
      throw new BadRequestException(
        'This course is not assigned to the selected enrollment.',
      );
    }
  }

  // Remove a course from the Activity page without deleting its history.
  async removeCourse(userId: number, enrollmentId: string, courseId: string) {
    const enrollment = await this.getEnrollment(enrollmentId, userId);

    await this.validateCourseAssignment(enrollmentId, courseId, enrollment);

    return this.prisma.activityCourse.upsert({
      where: {
        enrollmentId_courseId: {
          enrollmentId,
          courseId,
        },
      },
      create: {
        enrollmentId,
        courseId,
        isActive: false,
      },
      update: {
        isActive: false,
      },
    });
  }

  // Restore a previously removed course.
  async restoreCourse(userId: number, enrollmentId: string, courseId: string) {
    const enrollment = await this.getEnrollment(enrollmentId, userId);

    await this.validateCourseAssignment(enrollmentId, courseId, enrollment);

    return this.prisma.activityCourse.upsert({
      where: {
        enrollmentId_courseId: {
          enrollmentId,
          courseId,
        },
      },
      create: {
        enrollmentId,
        courseId,
        isActive: true,
      },
      update: {
        isActive: true,
      },
    });
  }

  // Create or update a midterm/final exam date.
  async saveExamSchedule(
    userId: number,
    enrollmentId: string,
    examType: string,
    dto: SaveExamScheduleDto,
  ) {
    await this.getEnrollment(enrollmentId, userId);

    if (!Object.values(ExamType).includes(examType as ExamType)) {
      throw new BadRequestException('Invalid exam type.');
    }

    const examDate = new Date(dto.examDate);

    if (Number.isNaN(examDate.getTime())) {
      throw new BadRequestException('Invalid exam date.');
    }

    return this.prisma.examSchedule.upsert({
      where: {
        enrollmentId_examType: {
          enrollmentId,
          examType: examType as ExamType,
        },
      },
      create: {
        enrollmentId,
        examType: examType as ExamType,
        examDate,
      },
      update: {
        examDate,
      },
    });
  }

  // Delete a midterm/final exam date.
  async deleteExamSchedule(
    userId: number,
    enrollmentId: string,
    examType: string,
  ) {
    await this.getEnrollment(enrollmentId, userId);

    if (!Object.values(ExamType).includes(examType as ExamType)) {
      throw new BadRequestException('Invalid exam type.');
    }

    return this.prisma.examSchedule.deleteMany({
      where: {
        enrollmentId,
        examType: examType as ExamType,
      },
    });
  }

  private async validateMaterialAccess(userId: number, materialId: string) {
    const material = await this.prisma.material.findUnique({
      where: { id: materialId },
      select: {
        id: true,
        title: true,
        courseId: true,
      },
    });

    if (!material) {
      throw new NotFoundException('Material not found.');
    }

    const enrollments = await this.prisma.courseEnrollment.findMany({
      where: { userId },
      select: {
        id: true,
        programId: true,
        academicYearId: true,
        semester: true,
      },
    });

    for (const enrollment of enrollments) {
      const assignment = await this.prisma.programCourse.findFirst({
        where: {
          programId: enrollment.programId,
          courseId: material.courseId,
          academicYearId: enrollment.academicYearId,
          semester: enrollment.semester,
        },
      });

      if (!assignment) continue;

      const activityCourse = await this.prisma.activityCourse.findUnique({
        where: {
          enrollmentId_courseId: {
            enrollmentId: enrollment.id,
            courseId: material.courseId,
          },
        },
      });

      // A course explicitly removed from Activity cannot be tracked.
      if (activityCourse && !activityCourse.isActive) continue;

      return material;
    }

    throw new ForbiddenException(
      'You are not enrolled in this course or it has been removed from your Activity list.',
    );
  }

  async recordMaterialOpen(userId: number, materialId: string) {
    await this.validateMaterialAccess(userId, materialId);

    return this.prisma.materialProgress.upsert({
      where: {
        userId_materialId: {
          userId,
          materialId,
        },
      },
      create: {
        userId,
        materialId,
        openCount: 1,
        firstOpenedAt: new Date(),
        lastOpenedAt: new Date(),
      },
      update: {
        openCount: {
          increment: 1,
        },
        lastOpenedAt: new Date(),
      },
    });
  }

  async completeMaterial(userId: number, materialId: string) {
    await this.validateMaterialAccess(userId, materialId);

    return this.prisma.materialProgress.upsert({
      where: {
        userId_materialId: {
          userId,
          materialId,
        },
      },
      create: {
        userId,
        materialId,
        openCount: 1,
        isCompleted: true,
        completedAt: new Date(),
      },
      update: {
        isCompleted: true,
        completedAt: new Date(),
      },
    });
  }

  async undoMaterialCompletion(userId: number, materialId: string) {
    await this.validateMaterialAccess(userId, materialId);

    const progress = await this.prisma.materialProgress.findUnique({
      where: {
        userId_materialId: {
          userId,
          materialId,
        },
      },
    });

    if (!progress) {
      throw new NotFoundException('Material progress not found.');
    }

    return this.prisma.materialProgress.update({
      where: {
        userId_materialId: {
          userId,
          materialId,
        },
      },
      data: {
        isCompleted: false,
        completedAt: null,
      },
    });
  }

  async getMaterialProgress(userId: number) {
    const records = await this.prisma.materialProgress.findMany({
      where: { userId },
      include: {
        material: {
          include: {
            course: {
              select: {
                id: true,
                title: true,
                code: true,
              },
            },
          },
        },
      },
      orderBy: {
        lastOpenedAt: 'desc',
      },
    });

    const grouped = new Map<
      string,
      {
        courseId: string;
        courseTitle: string;
        courseCode: string;
        openedMaterials: number;
        completedMaterials: number;
        materials: typeof records;
      }
    >();

    for (const record of records) {
      const course = record.material.course;

      if (!grouped.has(course.id)) {
        grouped.set(course.id, {
          courseId: course.id,
          courseTitle: course.title,
          courseCode: course.code,
          openedMaterials: 0,
          completedMaterials: 0,
          materials: [],
        });
      }

      const group = grouped.get(course.id)!;

      group.openedMaterials += 1;

      if (record.isCompleted) {
        group.completedMaterials += 1;
      }

      group.materials.push(record);
    }

    const courses = Array.from(grouped.values()).map((course) => ({
      ...course,
      completionRate:
        course.openedMaterials > 0
          ? Math.round(
              (course.completedMaterials / course.openedMaterials) * 100,
            )
          : 0,
    }));

    const openedMaterials = records.length;
    const completedMaterials = records.filter(
      (record) => record.isCompleted,
    ).length;

    return {
      summary: {
        openedMaterials,
        completedMaterials,
        completionRate:
          openedMaterials > 0
            ? Math.round((completedMaterials / openedMaterials) * 100)
            : 0,
      },
      courses,
    };
  }
}
