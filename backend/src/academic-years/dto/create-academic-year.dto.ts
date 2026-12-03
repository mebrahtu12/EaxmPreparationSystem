import { IsInt, IsNotEmpty, IsString, Min, MaxLength } from 'class-validator';

export class CreateAcademicYearDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  name!: string;

  @IsInt()
  @Min(1)
  order!: number;
}
