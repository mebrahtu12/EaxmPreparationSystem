import { IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';

export class UpdateProgramDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;

  @IsOptional()
  @IsUUID()
  departmentId?: string;
}
