import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Permission } from '@prisma/client';
import { RequirePermissions } from '../common/decorators/require-permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { UpdateTicketDto } from './dto/update-ticket.dto';
import { MaintenanceService } from './maintenance.service';

@ApiTags('maintenance')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('maintenance')
export class MaintenanceController {
  constructor(private readonly maintenance: MaintenanceService) {}

  @Get()
  @RequirePermissions(Permission.VIEW_ROOMS)
  findAll(
    @Query('status') status?: string,
    @Query('propertyId') propertyId?: string,
  ) {
    return this.maintenance.findAll({
      status: status?.trim() || undefined,
      propertyId: propertyId?.trim() || undefined,
    });
  }

  @Post()
  @RequirePermissions(Permission.EDIT_ROOMS)
  create(@Body() dto: CreateTicketDto) {
    return this.maintenance.create(dto);
  }

  @Patch(':id')
  @RequirePermissions(Permission.EDIT_ROOMS)
  update(@Param('id') id: string, @Body() dto: UpdateTicketDto) {
    return this.maintenance.update(id, dto);
  }
}
