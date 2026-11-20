import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class CreateProgramDto {
  @IsUUID()
  @IsNotEmpty()
  departmentId: string;

  @IsString()
  @IsNotEmpty()
  name: string;
}
