import { IsDateString } from 'class-validator';

export class SaveExamScheduleDto {
  @IsDateString()
  examDate: string;
}
