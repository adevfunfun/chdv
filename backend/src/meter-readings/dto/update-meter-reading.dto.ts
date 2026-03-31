import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, Min } from 'class-validator';

export class UpdateMeterReadingDto {
  @ApiProperty({ description: 'Chỉ số mới (chỉ bản ghi điện mới nhất của phòng)' })
  @IsNumber()
  @Min(0)
  newReading: number;
}
