import {
  Body,
  Controller,
  Delete,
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
import { CreateTenantDto } from './dto/create-tenant.dto';
import { UpdateTenantDto } from './dto/update-tenant.dto';
import { TenantsService } from './tenants.service';

@ApiTags('tenants')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('tenants')
export class TenantsController {
  constructor(private readonly tenants: TenantsService) {}

  @Get()
  @RequirePermissions(Permission.VIEW_ROOMS)
  findAll() {
    return this.tenants.findAll();
  }

  @Get(':id/history')
  @RequirePermissions(Permission.VIEW_ROOMS)
  history(@Param('id') id: string) {
    return this.tenants.history(id);
  }

  @Get(':id')
  @RequirePermissions(Permission.VIEW_ROOMS)
  findOne(@Param('id') id: string) {
    return this.tenants.findOne(id);
  }

  @Post()
  @RequirePermissions(Permission.EDIT_ROOMS)
  create(@Body() dto: CreateTenantDto) {
    return this.tenants.create(dto);
  }

  @Patch(':id')
  @RequirePermissions(Permission.EDIT_ROOMS)
  update(@Param('id') id: string, @Body() dto: UpdateTenantDto) {
    return this.tenants.update(id, dto);
  }

  @Delete(':id')
  @RequirePermissions(Permission.EDIT_ROOMS)
  remove(@Param('id') id: string) {
    return this.tenants.remove(id);
  }
}
