import { Controller, Post, Get, Body } from '@nestjs/common';

import { CoursesService } from './courses.service';
import { CreateCourseDto } from '../Courses/dto/create-course.dto';

@Controller('courses')
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  // CREATE COURSE
  @Post()
  async create(@Body() dto: CreateCourseDto) {
    return this.coursesService.create(dto);
  }

  // GET ALL COURSES
  @Get()
  async findAll() {
    return this.coursesService.findAll();
  }
}
