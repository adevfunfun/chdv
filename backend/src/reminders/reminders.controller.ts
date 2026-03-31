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
import { CreateReminderDto } from './dto/create-reminder.dto';
import { UpdateReminderDto } from './dto/update-reminder.dto';
import { RemindersService } from './reminders.service';

@ApiTags('reminders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('reminders')
export class RemindersController {
  constructor(private readonly reminders: RemindersService) {}

  @Get()
  @RequirePermissions(Permission.VIEW_ROOMS)
  findAll() {
    return this.reminders.findAll();
  }

  @Get(':id')
  @RequirePermissions(Permission.VIEW_ROOMS)
  @ApiOperation({ summary: 'Chi tiết nhắc việc' })
  findOne(@Param('id') id: string) {
    return this.reminders.findOne(id);
  }

  @Post()
  @RequirePermissions(Permission.EDIT_ROOMS)
  @ApiOperation({ summary: 'Tạo nhắc việc' })
  create(@Body() dto: CreateReminderDto) {
    return this.reminders.create(dto);
  }

  @Patch(':id')
  @RequirePermissions(Permission.EDIT_ROOMS)
  @ApiOperation({ summary: 'Sửa nhắc việc' })
  update(@Param('id') id: string, @Body() dto: UpdateReminderDto) {
    return this.reminders.update(id, dto);
  }

  @Delete(':id')
  @RequirePermissions(Permission.EDIT_ROOMS)
  remove(@Param('id') id: string) {
    return this.reminders.remove(id);
  }

  @Post(':id/mock-send')
  @RequirePermissions(Permission.EDIT_ROOMS)
  @ApiOperation({ summary: 'Mock automated reminder delivery' })
  mockSend(@Param('id') id: string) {
    return this.reminders.mockSend(id);
  }
}
