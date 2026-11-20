import {
  Controller,
  Post,
  Get,
  Patch,
  Body,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';

import { ProgramsService } from './programs.service';
import { CreateProgramDto } from './Dto/create-program.dto';
import { UpdateProgramDto } from './Dto/update-program.dto';

@Controller('programs')
export class ProgramsController {
  constructor(private readonly programsService: ProgramsService) {}

  // CREATE PROGRAM
  @Post()
  async create(@Body() dto: CreateProgramDto) {
    return this.programsService.create(dto);
  }

  // GET ALL PROGRAMS
  @Get()
  async findAll() {
    return this.programsService.findAll();
  }

  // GET PROGRAMS BY DEPARTMENT
  // Keep this route before @Get(':id')
  @Get('department/:departmentId')
  async findByDepartment(
    @Param('departmentId', ParseUUIDPipe) departmentId: string,
  ) {
    return this.programsService.findByDepartment(departmentId);
  }

  // GET ONE PROGRAM
  @Get(':id')
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.programsService.findOne(id);
  }

  // UPDATE PROGRAM
  @Patch(':id')
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateProgramDto,
  ) {
    return this.programsService.update(id, dto);
  }
}
