import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { CreateCourseDto } from '../Courses/dto/create-course.dto';

@Injectable()
export class CoursesService {
  constructor(private readonly prisma: PrismaService) {}

  // CREATE COURSE
  async create(dto: CreateCourseDto) {
    return this.prisma.$transaction(async (tx) => {
      const program = await tx.program.findUnique({
        where: { id: dto.programId },
      });

      if (!program) {
        throw new NotFoundException('Program not found.');
      }

      const academicYear = await tx.academicYear.findUnique({
        where: { id: dto.academicYearId },
      });

      if (!academicYear) {
        throw new NotFoundException('Academic year not found.');
      }

      // Reuse an existing course if its code already exists.
      let course = await tx.course.findUnique({
        where: { code: dto.code },
      });

      if (course && course.title !== dto.title) {
        throw new ConflictException(
          'This course code is already used by another course.',
        );
      }

      if (!course) {
        course = await tx.course.create({
          data: {
            title: dto.title,
            code: dto.code,
          },
        });
      }

      // Prevent assigning the same course twice
      // to the same program, year, and semester.
      const existingAssignment = await tx.programCourse.findUnique({
        where: {
          programId_courseId_academicYearId_semester: {
            programId: dto.programId,
            courseId: course.id,
            academicYearId: dto.academicYearId,
            semester: dto.semester,
          },
        },
      });

      if (existingAssignment) {
        throw new ConflictException(
          'This course is already assigned to this program, academic year, and semester.',
        );
      }

      const programCourse = await tx.programCourse.create({
        data: {
          programId: dto.programId,
          courseId: course.id,
          academicYearId: dto.academicYearId,
          semester: dto.semester,
        },
        include: {
          course: true,
          program: {
            include: {
              department: true,
            },
          },
          academicYear: true,
        },
      });

      return {
        message: 'Course created successfully.',
        programCourse,
      };
    });
  }

  // GET ALL COURSES WITH THEIR PROGRAM ASSIGNMENTS
  async findAll() {
    const courses = await this.prisma.programCourse.findMany({
      include: {
        course: true,
        program: {
          include: {
            department: true,
          },
        },
        academicYear: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return {
      message: 'Courses retrieved successfully.',
      total: courses.length,
      courses,
    };
  }
}
