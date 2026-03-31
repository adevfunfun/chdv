import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class SetPublicDto {
  @ApiProperty()
  @IsBoolean()
  isPublic: boolean;
}
