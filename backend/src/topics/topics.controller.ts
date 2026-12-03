import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
} from '@nestjs/common';

import { TopicsService } from './topics.service';
import { CreateTopicDto } from './dto/create-topic.dto';

@Controller('topics')
export class TopicsController {
  constructor(private readonly topicsService: TopicsService) {}

  // CREATE TOPIC
  @Post()
  create(@Body() dto: CreateTopicDto) {
    return this.topicsService.create(dto);
  }

  // GET ALL TOPICS
  @Get()
  findAll() {
    return this.topicsService.findAll();
  }

  // GET TOPICS BY COURSE
  @Get('course/:courseId')
  findByCourse(@Param('courseId') courseId: string) {
    return this.topicsService.findByCourse(courseId);
  }

  // GET ONE TOPIC
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.topicsService.findOne(id);
  }

  // UPDATE TOPIC
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: Partial<CreateTopicDto>) {
    return this.topicsService.update(id, dto);
  }

  // DELETE TOPIC
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.topicsService.remove(id);
  }
}
