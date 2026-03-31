import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsNumber, IsString, Max, Min } from 'class-validator';

export class CreateBillingDto {
  @ApiProperty()
  @IsString()
  contractId: string;

  @ApiProperty()
  @IsInt()
  @Min(2000)
  year: number;

  @ApiProperty()
  @IsInt()
  @Min(1)
  @Max(12)
  month: number;

  @ApiProperty()
  @IsNumber()
  @Min(0)
  rent: number;

  @ApiProperty()
  @IsNumber()
  @Min(0)
  electricity: number;

  @ApiProperty()
  @IsNumber()
  @Min(0)
  water: number;

  @ApiProperty()
  @IsNumber()
  @Min(0)
  services: number;
}
