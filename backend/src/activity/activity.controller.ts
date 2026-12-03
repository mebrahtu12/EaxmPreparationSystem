import {
  Controller,
  Get,
  Post,
  Patch,
  Put,
  Delete,
  Param,
  Body,
  Req,
  UseGuards,
} from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwtGuard';
import { ActivityService } from './activity.service';
import { SaveExamScheduleDto } from './dto/save-exam-schedule.dto';

@Controller('activity')
@UseGuards(JwtAuthGuard)
export class ActivityController {
  constructor(private readonly activityService: ActivityService) {}

  @Get()
  getActivity(@Req() req: { user: { userId: number } }) {
    return this.activityService.getActivity(req.user.userId);
  }

  @Patch('enrollments/:enrollmentId/courses/:courseId/remove')
  removeCourse(
    @Req() req: { user: { userId: number } },
    @Param('enrollmentId') enrollmentId: string,
    @Param('courseId') courseId: string,
  ) {
    return this.activityService.removeCourse(
      req.user.userId,
      enrollmentId,
      courseId,
    );
  }

  @Patch('enrollments/:enrollmentId/courses/:courseId/restore')
  restoreCourse(
    @Req() req: { user: { userId: number } },
    @Param('enrollmentId') enrollmentId: string,
    @Param('courseId') courseId: string,
  ) {
    return this.activityService.restoreCourse(
      req.user.userId,
      enrollmentId,
      courseId,
    );
  }

  @Put('exams/:enrollmentId/:examType')
  saveExamSchedule(
    @Req() req: { user: { userId: number } },
    @Param('enrollmentId') enrollmentId: string,
    @Param('examType') examType: string,
    @Body() dto: SaveExamScheduleDto,
  ) {
    return this.activityService.saveExamSchedule(
      req.user.userId,
      enrollmentId,
      examType,
      dto,
    );
  }

  @Delete('exams/:enrollmentId/:examType')
  deleteExamSchedule(
    @Req() req: { user: { userId: number } },
    @Param('enrollmentId') enrollmentId: string,
    @Param('examType') examType: string,
  ) {
    return this.activityService.deleteExamSchedule(
      req.user.userId,
      enrollmentId,
      examType,
    );
  }

  @Post('materials/:materialId/open')
  recordMaterialOpen(
    @Req() req: { user: { userId: number } },
    @Param('materialId') materialId: string,
  ) {
    return this.activityService.recordMaterialOpen(req.user.userId, materialId);
  }

  @Patch('materials/:materialId/complete')
  completeMaterial(
    @Req() req: { user: { userId: number } },
    @Param('materialId') materialId: string,
  ) {
    return this.activityService.completeMaterial(req.user.userId, materialId);
  }

  @Patch('materials/:materialId/incomplete')
  undoMaterialCompletion(
    @Req() req: { user: { userId: number } },
    @Param('materialId') materialId: string,
  ) {
    return this.activityService.undoMaterialCompletion(
      req.user.userId,
      materialId,
    );
  }

  @Get('progress')
  getMaterialProgress(@Req() req: { user: { userId: number } }) {
    return this.activityService.getMaterialProgress(req.user.userId);
  }
}
