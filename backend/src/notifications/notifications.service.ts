import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

type NotificationType = 'MATERIAL' | 'QUESTION';

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  // Create a notification for every registered user.
  async createForCourseStudents(
    courseId: string,
    type: NotificationType,
    title: string,
    message: string,
    targetId: string,
  ) {
    // Find all program/year/semester assignments for this course.
    const assignments = await this.prisma.programCourse.findMany({
      where: { courseId },
      select: {
        programId: true,
        academicYearId: true,
        semester: true,
      },
    });

    if (assignments.length === 0) {
      return { count: 0 };
    }

    // Find students subscribed to any matching semester.
    const enrollments = await this.prisma.courseEnrollment.findMany({
      where: {
        notificationsEnabled: true,
        OR: assignments.map((assignment) => ({
          programId: assignment.programId,
          academicYearId: assignment.academicYearId,
          semester: assignment.semester,
        })),
      },
      select: {
        userId: true,
      },
    });

    // Remove duplicate user IDs.
    const userIds = [...new Set(enrollments.map((item) => item.userId))];

    if (userIds.length === 0) {
      return { count: 0 };
    }

    // Create notifications for subscribed students.
    return this.prisma.notification.createMany({
      data: userIds.map((userId) => ({
        userId,
        type,
        title,
        message,
        targetId,
      })),
    });
  }

  // Get notifications belonging to the logged-in user.
  async findAll(userId: number) {
    return this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  // Get unread notification count.
  async getUnreadCount(userId: number) {
    const unreadCount = await this.prisma.notification.count({
      where: {
        userId,
        isRead: false,
      },
    });

    return { unreadCount };
  }

  // Mark one notification as read.
  async markAsRead(id: string, userId: number) {
    const result = await this.prisma.notification.updateMany({
      where: {
        id,
        userId,
      },
      data: {
        isRead: true,
      },
    });

    if (result.count === 0) {
      throw new NotFoundException('Notification not found.');
    }

    return { message: 'Notification marked as read.' };
  }

  // Mark all notifications as read.
  async markAllAsRead(userId: number) {
    const result = await this.prisma.notification.updateMany({
      where: {
        userId,
        isRead: false,
      },
      data: {
        isRead: true,
      },
    });

    return {
      message: 'All notifications marked as read.',
      updatedCount: result.count,
    };
  }

  async deleteNotification(userId: number, notificationId: string) {
    const notification = await this.prisma.notification.findFirst({
      where: {
        id: notificationId,
        userId,
      },
    });

    if (!notification) {
      throw new NotFoundException('Notification not found');
    }

    await this.prisma.notification.delete({
      where: {
        id: notificationId,
      },
    });

    return {
      message: 'Notification deleted successfully',
    };
  }
}
