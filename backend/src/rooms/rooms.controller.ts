import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PaymentStatus, Permission, RoomStatus } from '@prisma/client';
import { RequirePermissions } from '../common/decorators/require-permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { CreateRoomDto } from './dto/create-room.dto';
import { SetPublicDto } from './dto/set-public.dto';
import { UpdateRoomDto } from './dto/update-room.dto';
import { RoomsService } from './rooms.service';

@ApiTags('rooms')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('rooms')
export class RoomsController {
  constructor(private readonly rooms: RoomsService) {}

  @Get()
  @RequirePermissions(Permission.VIEW_ROOMS)
  @ApiOperation({ summary: 'List rooms with optional filters' })
  findAll(
    @Query('propertyId') propertyId?: string,
    @Query('status') status?: RoomStatus,
    @Query('paymentStatus') paymentStatus?: PaymentStatus,
  ) {
    return this.rooms.findAll({ propertyId, status, paymentStatus });
  }

  @Get('grid/:propertyId')
  @RequirePermissions(Permission.VIEW_ROOMS)
  @ApiOperation({ summary: 'Floor grid with layout variants for visualization' })
  grid(@Param('propertyId') propertyId: string) {
    return this.rooms.grid(propertyId);
  }

  @Get(':id/detail')
  @RequirePermissions(Permission.VIEW_ROOMS)
  @ApiOperation({ summary: 'Room detail for modal (tenant, billing, meters, contract)' })
  detail(@Param('id') id: string) {
    return this.rooms.detail(id);
  }

  @Patch(':id/public')
  @RequirePermissions(Permission.EDIT_ROOMS)
  @ApiOperation({ summary: 'Toggle public listing visibility' })
  setPublic(@Param('id') id: string, @Body() dto: SetPublicDto) {
    return this.rooms.setPublic(id, dto.isPublic);
  }

  @Post()
  @RequirePermissions(Permission.EDIT_ROOMS)
  create(@Body() dto: CreateRoomDto) {
    return this.rooms.create(dto);
  }

  @Patch(':id')
  @RequirePermissions(Permission.EDIT_ROOMS)
  update(@Param('id') id: string, @Body() dto: UpdateRoomDto) {
    return this.rooms.update(id, dto);
  }

  @Delete(':id')
  @RequirePermissions(Permission.EDIT_ROOMS)
  remove(@Param('id') id: string) {
    return this.rooms.remove(id);
  }
}
