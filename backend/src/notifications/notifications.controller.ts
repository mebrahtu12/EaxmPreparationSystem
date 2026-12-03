import {
  Controller,
  Get,
  Patch,
  Param,
  Req,
  UseGuards,
  Delete,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { NotificationsService } from './notifications.service';

@Controller('notifications')
@UseGuards(AuthGuard('jwt'))
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  findAll(@Req() req: { user: { userId: number } }) {
    return this.notificationsService.findAll(req.user.userId);
  }

  @Get('unread-count')
  getUnreadCount(@Req() req: { user: { userId: number } }) {
    return this.notificationsService.getUnreadCount(req.user.userId);
  }

  @Patch('read-all')
  markAllAsRead(@Req() req: { user: { userId: number } }) {
    return this.notificationsService.markAllAsRead(req.user.userId);
  }

  @Patch(':id/read')
  markAsRead(
    @Param('id') id: string,
    @Req() req: { user: { userId: number } },
  ) {
    return this.notificationsService.markAsRead(id, req.user.userId);
  }

  @Delete(':id')
  @UseGuards(AuthGuard('jwt'))
  deleteNotification(
    @Req() req: { user: { userId: number } },
    @Param('id') id: string,
  ) {
    return this.notificationsService.deleteNotification(req.user.userId, id);
  }
}
