import { Controller, Get, Header, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { Permission } from '@prisma/client';
import { RequirePermissions } from '../common/decorators/require-permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { ReportsService } from './reports.service';

@ApiTags('reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('reports')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get('export/rooms')
  @RequirePermissions(Permission.VIEW_FINANCE)
  @ApiOperation({ summary: 'Download rooms CSV' })
  @Header('Content-Type', 'text/csv')
  async rooms(@Res({ passthrough: false }) res: Response) {
    const csv = await this.reports.roomsCsv();
    res.setHeader('Content-Disposition', 'attachment; filename="rooms.csv"');
    res.send(csv);
  }

  @Get('export/billings')
  @RequirePermissions(Permission.VIEW_FINANCE)
  @ApiOperation({ summary: 'Download billings CSV' })
  @Header('Content-Type', 'text/csv')
  async billings(@Res({ passthrough: false }) res: Response) {
    const csv = await this.reports.billingsCsv();
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="billings.csv"',
    );
    res.send(csv);
  }
}
