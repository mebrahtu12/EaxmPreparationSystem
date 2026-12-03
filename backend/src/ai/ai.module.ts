import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { AiContextService } from './ai-context/ai-context.service';
import { MaterialTextService } from './material-text/material-text.service';
import { AiConversationService } from './ai-conversation.service';

@Module({
  imports: [PrismaModule],
  controllers: [AiController],
  providers: [
    AiService,
    AiContextService,
    MaterialTextService,
    AiConversationService,
  ],
})
export class AiModule {}
