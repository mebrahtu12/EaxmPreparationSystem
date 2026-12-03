import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { EmailService } from './email/email.service';
import { EmailModule } from './email/email.module';
import { CloudinaryService } from './cloudinary/cloudinary.service';
import { CloudinaryController } from './cloudinary/cloudinary.controller';
import { CloudinaryModule } from './cloudinary/cloudinary.module';
import { DepartmentsModule } from './departments/departments.module';
import { ProgramsService } from './Programs/programs.service';
import { ProgramsController } from './Programs/programs.controller';
import { ProgramsModule } from './Programs/programs.module';
import { CoursesService } from './Courses/courses.service';
import { CoursesController } from './Courses/courses.controller';
import { CoursesModule } from './Courses/courses.module';
import { AcademicYearsService } from './academic-years/academic-years.service';
import { AcademicYearsController } from './academic-years/academic-years.controller';
import { AcademicYearsModule } from './academic-years/academic-years.module';
import { TopicsModule } from './topics/topics.module';
import { MaterialsModule } from './materials/materials.module';
import { QuestionsService } from './questions/questions.service';
import { QuestionsModule } from './questions/questions.module';
import { NotificationsModule } from './notifications/notifications.module';
import { EnrollmentsModule } from './enrollments/enrollments.module';
import { AiModule } from './ai/ai.module';
import { ActivityService } from './activity/activity.service';
import { ActivityModule } from './activity/activity.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    AuthModule,
    EmailModule,
    CloudinaryModule,
    DepartmentsModule,
    ProgramsModule,
    CoursesModule,
    AcademicYearsModule,
    TopicsModule,
    MaterialsModule,
    QuestionsModule,
    NotificationsModule,
    EnrollmentsModule,
    AiModule,
    ActivityModule,
  ],
  controllers: [
    AppController,
    CloudinaryController,
    ProgramsController,
    CoursesController,
    AcademicYearsController,
  ],
  providers: [
    AppService,
    EmailService,
    CloudinaryService,
    ProgramsService,
    CoursesService,
    AcademicYearsService,
    QuestionsService,
    ActivityService,
  ],
})
export class AppModule {}
