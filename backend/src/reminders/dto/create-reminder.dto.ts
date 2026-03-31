import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsString, MinLength } from 'class-validator';

export class CreateReminderDto {
  @ApiProperty({ example: 'PAYMENT' })
  @IsString()
  @MinLength(1)
  type: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  message: string;

  @ApiProperty({ example: '2025-04-01T08:00:00.000Z' })
  @IsDateString()
  dueDate: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  entityRef?: string;

  @ApiProperty({ description: 'Nhắc ai (tên người / bộ phận)' })
  @IsString()
  @MinLength(1)
  assigneeName: string;

  @ApiPropertyOptional({ example: '+84901234567' })
  @IsOptional()
  @IsString()
  contactPhone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  contactEmail?: string;

  @ApiPropertyOptional({
    description: 'Cách liên hệ (gọi điện, Zalo, email, gặp trực tiếp…)',
  })
  @IsOptional()
  @IsString()
  contactHow?: string;
}
