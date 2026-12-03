import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { CreateAcademicYearDto } from './dto/create-academic-year.dto';

@Injectable()
export class AcademicYearsService {
  constructor(private prisma: PrismaService) {}

  // CREATE ACADEMIC YEAR
  async create(dto: CreateAcademicYearDto) {
    const name = dto.name.trim();

    const existingYear = await this.prisma.academicYear.findFirst({
      where: {
        OR: [{ name }, { order: dto.order }],
      },
    });

    if (existingYear) {
      throw new ConflictException(
        'An academic year with this name or order already exists.',
      );
    }

    const academicYear = await this.prisma.academicYear.create({
      data: {
        name,
        order: dto.order,
      },
    });

    return {
      message: 'Academic year created successfully.',
      academicYear,
    };
  }

  // GET ALL ACADEMIC YEARS
  async findAll() {
    const academicYears = await this.prisma.academicYear.findMany({
      orderBy: {
        order: 'asc',
      },
    });

    return {
      total: academicYears.length,
      academicYears,
    };
  }

  // GET ONE ACADEMIC YEAR
  async findOne(id: string) {
    const academicYear = await this.prisma.academicYear.findUnique({
      where: { id },
    });

    if (!academicYear) {
      throw new NotFoundException('Academic year not found.');
    }

    return {
      academicYear,
    };
  }
}
