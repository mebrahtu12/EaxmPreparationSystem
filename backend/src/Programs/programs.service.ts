import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { CreateProgramDto } from './Dto/create-program.dto';
import { UpdateProgramDto } from './Dto/update-program.dto';

@Injectable()
export class ProgramsService {
  constructor(private readonly prisma: PrismaService) {}

  // CREATE PROGRAM
  async create(dto: CreateProgramDto) {
    const department = await this.prisma.department.findUnique({
      where: { id: dto.departmentId },
    });

    if (!department) {
      throw new NotFoundException('Department not found');
    }

    const existingProgram = await this.prisma.program.findUnique({
      where: {
        departmentId_name: {
          departmentId: dto.departmentId,
          name: dto.name,
        },
      },
    });

    if (existingProgram) {
      throw new ConflictException(
        'This program already exists in this department',
      );
    }

    const program = await this.prisma.program.create({
      data: {
        departmentId: dto.departmentId,
        name: dto.name,
      },
      include: {
        department: true,
      },
    });

    return {
      message: 'Program created successfully',
      program,
    };
  }

  // GET ALL PROGRAMS
  async findAll() {
    const programs = await this.prisma.program.findMany({
      include: {
        department: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return {
      message: 'Programs retrieved successfully',
      total: programs.length,
      programs,
    };
  }

  // GET PROGRAMS BY DEPARTMENT
  async findByDepartment(departmentId: string) {
    const department = await this.prisma.department.findUnique({
      where: { id: departmentId },
    });

    if (!department) {
      throw new NotFoundException('Department not found');
    }

    const programs = await this.prisma.program.findMany({
      where: {
        departmentId,
      },
      include: {
        department: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return {
      message: 'Department programs retrieved successfully',
      department: department.name,
      total: programs.length,
      programs,
    };
  }

  // GET ONE PROGRAM
  async findOne(id: string) {
    const program = await this.prisma.program.findUnique({
      where: { id },
      include: {
        department: true,
        courses: {
          include: {
            course: true,
            academicYear: true,
          },
          orderBy: [
            {
              academicYear: {
                order: 'asc',
              },
            },
            {
              semester: 'asc',
            },
          ],
        },
      },
    });

    if (!program) {
      throw new NotFoundException('Program not found');
    }

    return {
      message: 'Program retrieved successfully',
      program,
    };
  }

  // UPDATE PROGRAM
  async update(id: string, dto: UpdateProgramDto) {
    if (dto.name === undefined && dto.departmentId === undefined) {
      throw new BadRequestException('Provide at least one field to update');
    }

    const currentProgram = await this.prisma.program.findUnique({
      where: { id },
    });

    if (!currentProgram) {
      throw new NotFoundException('Program not found');
    }

    const newDepartmentId = dto.departmentId ?? currentProgram.departmentId;

    const newName = dto.name ?? currentProgram.name;

    if (dto.departmentId !== undefined) {
      const department = await this.prisma.department.findUnique({
        where: { id: dto.departmentId },
      });

      if (!department) {
        throw new NotFoundException('Department not found');
      }
    }

    const existingProgram = await this.prisma.program.findUnique({
      where: {
        departmentId_name: {
          departmentId: newDepartmentId,
          name: newName,
        },
      },
    });

    if (existingProgram && existingProgram.id !== id) {
      throw new ConflictException(
        'A program with this name already exists in this department',
      );
    }

    const updatedProgram = await this.prisma.program.update({
      where: { id },
      data: {
        name: dto.name,
        departmentId: dto.departmentId,
      },
      include: {
        department: true,
      },
    });

    return {
      message: 'Program updated successfully',
      program: updatedProgram,
    };
  }
}
