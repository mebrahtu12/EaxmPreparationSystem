import { Module } from '@nestjs/common';

import { ActivityController } from './activity.controller';
import { ActivityService } from './activity.service';
import { JwtAuthGuard } from '../auth/guards/jwtGuard';

@Module({
  controllers: [ActivityController],
  providers: [ActivityService, JwtAuthGuard],
})
export class ActivityModule {}
