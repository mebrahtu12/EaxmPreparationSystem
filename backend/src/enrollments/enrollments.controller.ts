import {
  Body,
  Controller,
  Get,
  Patch,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import { AuthGuard } from '@nestjs/passport';
import { EnrollmentsService } from './enrollments.service';
import { CreateEnrollmentDto } from './dto/create-enrollment.dto';

@Controller('enrollments')
@UseGuards(AuthGuard('jwt'))
export class EnrollmentsController {
  constructor(private readonly enrollmentsService: EnrollmentsService) {}

  @Post()
  create(
    @Req() req: { user: { userId: number } },
    @Body() dto: CreateEnrollmentDto,
  ) {
    return this.enrollmentsService.create(req.user.userId, dto);
  }

  @Get('my')
  findMyEnrollments(@Req() req: { user: { userId: number } }) {
    return this.enrollmentsService.findMyEnrollments(req.user.userId);
  }

  @Patch(':id')
  updateNotificationPreference(
    @Req() req: { user: { userId: number } },
    @Param('id') id: string,
    @Body('notificationsEnabled') notificationsEnabled: boolean,
  ) {
    return this.enrollmentsService.updateNotificationPreference(
      req.user.userId,
      id,
      notificationsEnabled,
    );
  }
}
