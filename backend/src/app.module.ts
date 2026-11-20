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
  ],
  controllers: [AppController, CloudinaryController, ProgramsController],
  providers: [AppService, EmailService, CloudinaryService, ProgramsService],
})
export class AppModule {}
