import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

import { Type } from 'class-transformer';

export enum QuestionType {
  MCQ = 'MCQ',
  TRUE_FALSE = 'TRUE_FALSE',
  SHORT_ANSWER = 'SHORT_ANSWER',
}

export class QuestionOptionDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  optionText: string;

  @IsInt()
  @Min(1)
  order: number;

  @IsBoolean()
  isCorrect: boolean;
}

export class CreateQuestionDto {
  @IsUUID()
  courseId: string;

  @IsOptional()
  @IsUUID()
  topicId?: string;

  @IsString()
  @IsNotEmpty()
  questionText: string;

  @IsEnum(QuestionType)
  questionType: QuestionType;

  @IsNumber()
  @Min(0.1)
  marks: number;

  @IsOptional()
  @IsString()
  explanation?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuestionOptionDto)
  options?: QuestionOptionDto[];

  @IsOptional()
  correctBoolean?: boolean;

  @IsOptional()
  @IsString()
  expectedAnswer?: string;
}
