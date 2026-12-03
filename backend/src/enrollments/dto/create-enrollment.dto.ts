import { IsBoolean, IsIn, IsNotEmpty, IsString } from 'class-validator';

export class CreateEnrollmentDto {
  @IsString()
  @IsNotEmpty()
  programId: string;

  @IsString()
  @IsNotEmpty()
  academicYearId: string;

  @IsIn(['FIRST', 'SECOND'])
  semester: 'FIRST' | 'SECOND';

  @IsBoolean()
  notificationsEnabled: boolean;
}
