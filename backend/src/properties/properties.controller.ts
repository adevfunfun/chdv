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
import { CreatePropertyDto } from './dto/create-property.dto';
import { UpdatePropertyDto } from './dto/update-property.dto';
import { PropertiesService } from './properties.service';

@ApiTags('properties')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('properties')
export class PropertiesController {
  constructor(private readonly properties: PropertiesService) {}

  @Get()
  @RequirePermissions(Permission.VIEW_ROOMS)
  @ApiOperation({ summary: 'List properties' })
  findAll() {
    return this.properties.findAll();
  }

  @Get(':id')
  @RequirePermissions(Permission.VIEW_ROOMS)
  findOne(@Param('id') id: string) {
    return this.properties.findOne(id);
  }

  @Post()
  @RequirePermissions(Permission.EDIT_ROOMS)
  create(@Body() dto: CreatePropertyDto) {
    return this.properties.create(dto);
  }

  @Patch(':id')
  @RequirePermissions(Permission.EDIT_ROOMS)
  update(@Param('id') id: string, @Body() dto: UpdatePropertyDto) {
    return this.properties.update(id, dto);
  }

  @Delete(':id')
  @RequirePermissions(Permission.EDIT_ROOMS)
  remove(@Param('id') id: string) {
    return this.properties.remove(id);
  }
}
