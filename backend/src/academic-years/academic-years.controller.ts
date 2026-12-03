import { Controller, Get, Post, Body, Param } from '@nestjs/common';

import { AcademicYearsService } from './academic-years.service';
import { CreateAcademicYearDto } from './dto/create-academic-year.dto';

@Controller('academic-years')
export class AcademicYearsController {
  constructor(private readonly academicYearsService: AcademicYearsService) {}

  // CREATE ACADEMIC YEAR
  @Post()
  create(@Body() dto: CreateAcademicYearDto) {
    return this.academicYearsService.create(dto);
  }

  // GET ALL ACADEMIC YEARS
  @Get()
  findAll() {
    return this.academicYearsService.findAll();
  }

  // GET ONE ACADEMIC YEAR
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.academicYearsService.findOne(id);
  }
}
