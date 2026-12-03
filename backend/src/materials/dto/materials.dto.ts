import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class MaterialsDto {
  @IsUUID()
  courseId: string;

  @IsOptional()
  @IsUUID()
  topicId?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  title: string;
}
