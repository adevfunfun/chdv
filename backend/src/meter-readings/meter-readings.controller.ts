import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Permission } from '@prisma/client';
import { RequirePermissions } from '../common/decorators/require-permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { CreateMeterReadingDto } from './dto/create-meter-reading.dto';
import { UpdateMeterReadingDto } from './dto/update-meter-reading.dto';
import { MeterReadingsService } from './meter-readings.service';

@ApiTags('meter-readings')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('meter-readings')
export class MeterReadingsController {
  constructor(private readonly meters: MeterReadingsService) {}

  @Post()
  @RequirePermissions(Permission.EDIT_ROOMS)
  @ApiOperation({ summary: 'Record reading; usage auto-calculated' })
  create(@Body() dto: CreateMeterReadingDto) {
    return this.meters.create(dto);
  }

  @Patch(':id')
  @RequirePermissions(Permission.EDIT_ROOMS)
  @ApiOperation({ summary: 'Sửa chỉ số mới — chỉ bản ghi điện mới nhất của phòng' })
  update(@Param('id') id: string, @Body() dto: UpdateMeterReadingDto) {
    return this.meters.update(id, dto);
  }

  @Get('property/:propertyId')
  @RequirePermissions(Permission.VIEW_ROOMS)
  @ApiOperation({ summary: 'Tất cả chỉ số phòng thuộc tòa' })
  byProperty(@Param('propertyId') propertyId: string) {
    return this.meters.byProperty(propertyId);
  }

  @Get('room/:roomId')
  @RequirePermissions(Permission.VIEW_ROOMS)
  byRoom(@Param('roomId') roomId: string) {
    return this.meters.byRoom(roomId);
  }
}
