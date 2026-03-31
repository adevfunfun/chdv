import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Permission } from '@prisma/client';
import { RequirePermissions } from '../common/decorators/require-permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { CreateDebtDto } from './dto/create-debt.dto';
import { DebtService } from './debt.service';

@ApiTags('debt')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('debts')
export class DebtController {
  constructor(private readonly debt: DebtService) {}

  @Get()
  @RequirePermissions(Permission.VIEW_FINANCE)
  findAll() {
    return this.debt.findAll();
  }

  @Post()
  @RequirePermissions(Permission.VIEW_FINANCE)
  create(@Body() dto: CreateDebtDto) {
    return this.debt.create(dto);
  }

  @Patch(':id/settle')
  @RequirePermissions(Permission.MANAGE_PAYMENTS)
  @ApiOperation({ summary: 'Mark debt as settled' })
  settle(@Param('id') id: string) {
    return this.debt.settle(id);
  }
}
