import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

import { AiService } from './ai.service';
import { AiConversationService } from './ai-conversation.service';
import { AskAiDto } from './dto/ask-ai.dto';
import { CreateConversationDto } from './dto/create-conversation.dto';

interface AuthenticatedRequest {
  user: {
    userId: number;
    email: string;
  };
}

@Controller('ai')
@UseGuards(AuthGuard('jwt'))
export class AiController {
  constructor(
    private readonly aiService: AiService,
    private readonly conversationService: AiConversationService,
  ) {}

  @Post('chat')
  chat(@Body() dto: AskAiDto, @Req() req: AuthenticatedRequest) {
    return this.aiService.chat(dto, req.user.userId);
  }

  @Post('conversations')
  createConversation(
    @Body() dto: CreateConversationDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.conversationService.create(req.user.userId, dto);
  }

  @Get('conversations')
  getConversations(@Req() req: AuthenticatedRequest) {
    return this.conversationService.findAll(req.user.userId);
  }

  @Get('conversations/:id')
  getConversation(@Param('id') id: string, @Req() req: AuthenticatedRequest) {
    return this.conversationService.findOne(req.user.userId, id);
  }

  @Delete('conversations/:id')
  deleteConversation(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.conversationService.remove(req.user.userId, id);
  }
}
