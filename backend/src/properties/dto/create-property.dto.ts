import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsDateString,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class CreatePropertyDto {
  @ApiProperty()
  @IsString()
  @MinLength(1)
  name: string;

  @ApiProperty()
  @IsString()
  @MinLength(1)
  address: string;

  @ApiPropertyOptional({ description: 'Phường / xã (lọc listings)' })
  @IsOptional()
  @IsString()
  ward?: string;

  @ApiPropertyOptional({ description: 'Vĩ độ (Google Maps)' })
  @IsOptional()
  @IsNumber()
  lat?: number;

  @ApiPropertyOptional({ description: 'Kinh độ (Google Maps)' })
  @IsOptional()
  @IsNumber()
  lng?: number;

  @ApiProperty({ minimum: 1 })
  @IsInt()
  @Min(1)
  numberOfFloors: number;

  @ApiPropertyOptional({
    description:
      'Ngày thu tiền phòng trong tháng (1–28); để trống = chưa đặt',
    minimum: 1,
    maximum: 28,
  })
  @IsOptional()
  @ValidateIf((_, v) => v !== null && v !== undefined)
  @IsInt()
  @Min(1)
  @Max(28)
  rentCollectionDay?: number | null;

  @ApiPropertyOptional({ description: 'Mô tả / giới thiệu tòa nhà' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ description: 'URL ảnh bìa (để trống = dùng ảnh phòng)' })
  @IsOptional()
  @IsString()
  coverImageUrl?: string;

  @ApiPropertyOptional({ type: [String], description: 'Thư viện ảnh (URL)' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  galleryImageUrls?: string[];

  @ApiPropertyOptional({
    type: [String],
    description: 'Video / clip (YouTube, mp4, …)',
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  videoUrls?: string[];

  @ApiPropertyOptional({ description: 'Chỉ số công tơ điện tổng tòa' })
  @IsOptional()
  @IsNumber()
  mainElectricityReading?: number;

  @ApiPropertyOptional({ description: 'Chỉ số công tơ nước tổng tòa' })
  @IsOptional()
  @IsNumber()
  mainWaterReading?: number;

  @ApiPropertyOptional({ description: 'Thời điểm ghi chỉ số tổng (ISO)' })
  @IsOptional()
  @IsDateString()
  mainMeterReadingAt?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  mainElectricityPhotoUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  mainWaterPhotoUrl?: string;
}
