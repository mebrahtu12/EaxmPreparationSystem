import {
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export enum AiContextType {
  COURSE = 'COURSE',
  MATERIAL = 'MATERIAL',
  QUESTION = 'QUESTION',
}

export class AskAiDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  message!: string;

  @IsOptional()
  @IsString()
  @IsIn(['en', 'am'])
  language?: 'en' | 'am';

  @IsOptional()
  @IsEnum(AiContextType)
  contextType?: AiContextType;

  @IsOptional()
  @IsUUID()
  contextId?: string;

  // Conversation ID for continuing an existing chat
  @IsOptional()
  @IsUUID()
  conversationId?: string;
}
