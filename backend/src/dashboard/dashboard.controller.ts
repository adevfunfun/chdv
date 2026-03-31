import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Permission } from '@prisma/client';
import { RequireAnyPermission } from '../common/decorators/require-any-permission.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { DashboardService } from './dashboard.service';

@ApiTags('dashboard')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('summary')
  @RequireAnyPermission(Permission.VIEW_ROOMS, Permission.VIEW_FINANCE)
  @ApiOperation({ summary: 'KPIs: occupancy, revenue, unpaid' })
  summary() {
    return this.dashboard.summary();
  }

  @Get('meter-reading-alerts')
  @RequireAnyPermission(Permission.VIEW_ROOMS, Permission.VIEW_FINANCE)
  @ApiOperation({
    summary:
      'Trước ngày thu tiền 1 ngày: phòng chưa ghi điện/nước trong tháng (VN)',
  })
  meterReadingAlerts() {
    return this.dashboard.meterReadingAlerts();
  }
}
