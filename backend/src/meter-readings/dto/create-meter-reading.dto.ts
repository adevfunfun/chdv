import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { MeterType } from '@prisma/client';
import { IsEnum, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateMeterReadingDto {
  @ApiProperty()
  @IsString()
  roomId: string;

  @ApiProperty({ enum: MeterType })
  @IsEnum(MeterType)
  type: MeterType;

  @ApiProperty()
  @IsNumber()
  @Min(0)
  oldReading: number;

  @ApiProperty()
  @IsNumber()
  @Min(0)
  newReading: number;

  @ApiProperty({ required: false })
  @IsOptional()
  readingDate?: string;

  @ApiPropertyOptional({
    description: 'URL ảnh hoặc data URL (base64) chụp công tơ',
  })
  @IsOptional()
  @IsString()
  photoUrl?: string;
}
