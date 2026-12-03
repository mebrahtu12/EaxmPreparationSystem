import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateConversationDto } from './dto/create-conversation.dto';

@Injectable()
export class AiConversationService {
  constructor(private readonly prisma: PrismaService) {}

  // Create a new conversation
  async create(userId: number, dto: CreateConversationDto) {
    const title: string =
      typeof dto.title === 'string' && dto.title.trim().length > 0
        ? dto.title.trim()
        : 'New conversation';

    const conversation = await this.prisma.aiConversation.create({
      data: {
        userId,
        title,
      },
    });

    return {
      success: true,
      conversation,
    };
  }

  // Get all conversations belonging to the logged-in user
  async findAll(userId: number) {
    const conversations = await this.prisma.aiConversation.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        title: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: { messages: true },
        },
      },
    });

    return {
      success: true,
      conversations,
    };
  }

  // Get one conversation and its messages
  async findOne(userId: number, conversationId: string) {
    const conversation = await this.prisma.aiConversation.findFirst({
      where: {
        id: conversationId,
        userId,
      },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found.');
    }

    return {
      success: true,
      conversation,
    };
  }

  // Delete a conversation and its messages
  async remove(userId: number, conversationId: string) {
    const conversation = await this.prisma.aiConversation.findFirst({
      where: {
        id: conversationId,
        userId,
      },
      select: { id: true },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found.');
    }

    await this.prisma.aiConversation.delete({
      where: { id: conversationId },
    });

    return {
      success: true,
      message: 'Conversation deleted successfully.',
    };
  }
  // Get the conversation and its recent messages for AI context
  async getChatHistory(userId: number, conversationId: string) {
    const conversation = await this.prisma.aiConversation.findFirst({
      where: {
        id: conversationId,
        userId,
      },
      include: {
        messages: {
          orderBy: {
            createdAt: 'desc',
          },
          take: 20,
        },
      },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found.');
    }

    return {
      conversation,
      messages: conversation.messages.reverse(),
    };
  }

  // Save the user's message and AI response
  async saveExchange(
    userId: number,
    conversationId: string,
    userMessage: string,
    assistantMessage: string,
  ) {
    const conversation = await this.prisma.aiConversation.findFirst({
      where: {
        id: conversationId,
        userId,
      },
      select: {
        id: true,
        title: true,
      },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found.');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.aiMessage.createMany({
        data: [
          {
            conversationId,
            role: 'USER',
            content: userMessage,
          },
          {
            conversationId,
            role: 'ASSISTANT',
            content: assistantMessage,
          },
        ],
      });

      await tx.aiConversation.update({
        where: {
          id: conversationId,
          userId,
        },
        data: {
          updatedAt: new Date(),
          ...(conversation.title === 'New conversation'
            ? {
                title: userMessage.slice(0, 60),
              }
            : {}),
        },
      });
    });

    return { success: true };
  }
}
