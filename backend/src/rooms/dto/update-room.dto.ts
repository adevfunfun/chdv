import { PartialType } from '@nestjs/swagger';
import { CreateRoomDto } from './create-room.dto';
import { OmitType } from '@nestjs/swagger';

export class UpdateRoomDto extends PartialType(
  OmitType(CreateRoomDto, ['propertyId'] as const),
) {}
