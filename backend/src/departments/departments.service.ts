import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CloudinaryService } from '../cloudinary/cloudinary.service';
import { CreateDepartmentDto } from './DTO/create-department.dto';
import { UpdateDepartmentDto } from './DTO/update-department.dto';

@Injectable()
export class DepartmentsService {
  constructor(
    private prisma: PrismaService,
    private cloudinary: CloudinaryService,
  ) {}

  async create(dto: CreateDepartmentDto, image?: Express.Multer.File) {
    // Upload image to Cloudinary
    let imageUrl: string | null = null;

    if (image) {
      imageUrl = await this.cloudinary.uploadImage(image);
    }

    // Save department information in PostgreSQL
    const department = await this.prisma.department.create({
      data: {
        name: dto.name,
        status: dto.status ?? 'ACTIVE',
        stream: dto.stream ?? 'NATURAL',
        imageUrl,
      },
    });

    return {
      message: 'Department created successfully',
      department,
    };
  }

  async update(
    id: string,
    dto: UpdateDepartmentDto,
    image?: Express.Multer.File,
  ) {
    // Check whether the department exists
    const existingDepartment = await this.prisma.department.findUnique({
      where: { id },
    });

    if (!existingDepartment) {
      throw new NotFoundException('Department not found');
    }

    // Upload a new image only if one was provided
    let imageUrl = existingDepartment.imageUrl;

    if (image) {
      imageUrl = await this.cloudinary.uploadImage(image);
    }

    // Update department in PostgreSQL
    const updatedDepartment = await this.prisma.department.update({
      where: { id },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.status !== undefined && { status: dto.status }),
        imageUrl,
      },
    });

    return {
      message: 'Department updated successfully',
      department: updatedDepartment,
    };
  }

  async remove(id: string) {
    const department = await this.prisma.department.findUnique({
      where: { id },
    });

    if (!department) {
      throw new NotFoundException('Department not found.');
    }

    await this.prisma.department.delete({
      where: { id },
    });

    return {
      message: 'Department deleted successfully.',
    };
  }

  async findAll() {
    const departments = await this.prisma.department.findMany({
      where: {
        status: 'ACTIVE',
      },
      orderBy: {
        name: 'asc',
      },
      include: {
        _count: {
          select: {
            programs: true,
          },
        },
      },
    });

    return {
      message: 'Departments retrieved successfully',
      departments,
    };
  }

  async findOne(id: string) {
    const department = await this.prisma.department.findUnique({
      where: {
        id,
      },
      include: {
        _count: {
          select: {
            programs: true,
          },
        },
      },
    });

    if (!department) {
      throw new NotFoundException('Department not found');
    }

    return {
      message: 'Department retrieved successfully',
      department,
    };
  }
}
