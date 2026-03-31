import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Permission } from '@prisma/client';
import { RequirePermissions } from '../common/decorators/require-permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { ContractsService } from './contracts.service';
import { CreateContractDto } from './dto/create-contract.dto';
import { CheckoutDto } from './dto/checkout.dto';

@ApiTags('contracts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('contracts')
export class ContractsController {
  constructor(private readonly contracts: ContractsService) {}

  @Get()
  @RequirePermissions(Permission.VIEW_ROOMS)
  findAll() {
    return this.contracts.findAll();
  }

  @Get('alerts/expiring')
  @RequirePermissions(Permission.VIEW_ROOMS)
  @ApiOperation({ summary: 'Contracts ending within 30 days' })
  expiring() {
    return this.contracts.expiringSoon(30);
  }

  @Get(':id')
  @RequirePermissions(Permission.VIEW_ROOMS)
  findOne(@Param('id') id: string) {
    return this.contracts.findOne(id);
  }

  @Post()
  @RequirePermissions(Permission.EDIT_ROOMS)
  create(@Body() dto: CreateContractDto) {
    return this.contracts.create(dto);
  }

  @Post(':id/checkout')
  @RequirePermissions(Permission.EDIT_ROOMS)
  @ApiOperation({ summary: 'Close contract, free room, record deposit movements' })
  checkout(@Param('id') id: string, @Body() dto: CheckoutDto) {
    return this.contracts.checkout(id, dto);
  }
}
