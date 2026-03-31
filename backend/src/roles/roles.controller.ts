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
import { RequireAnyPermission } from '../common/decorators/require-any-permission.decorator';
import { RequirePermissions } from '../common/decorators/require-permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { RolesService } from './roles.service';

@ApiTags('roles')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('roles')
export class RolesController {
  constructor(private readonly roles: RolesService) {}

  @Get()
  @RequireAnyPermission(Permission.MANAGE_USERS, Permission.MANAGE_ROLES)
  @ApiOperation({ summary: 'Danh sách vai trò (nhân viên / cấu hình vai trò)' })
  list() {
    return this.roles.list();
  }

  @Post()
  @RequirePermissions(Permission.MANAGE_ROLES)
  @ApiOperation({ summary: 'Tạo vai trò tùy chỉnh' })
  create(@Body() dto: CreateRoleDto) {
    return this.roles.create(dto);
  }

  @Patch(':id')
  @RequirePermissions(Permission.MANAGE_ROLES)
  @ApiOperation({ summary: 'Sửa tên / bộ quyền của vai trò' })
  update(@Param('id') id: string, @Body() dto: UpdateRoleDto) {
    return this.roles.update(id, dto);
  }

  @Delete(':id')
  @RequirePermissions(Permission.MANAGE_ROLES)
  @ApiOperation({ summary: 'Xóa vai trò (không phải hệ thống, không còn user)' })
  remove(@Param('id') id: string) {
    return this.roles.remove(id);
  }
}
