import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PaymentStatus, Permission } from '@prisma/client';
import { RequireAnyPermission } from '../common/decorators/require-any-permission.decorator';
import { RequirePermissions } from '../common/decorators/require-permissions.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { BillingService } from './billing.service';
import { CreateBillingDto } from './dto/create-billing.dto';
import { RecordPaymentDto } from './dto/record-payment.dto';
import { RecordRoomCollectDto } from './dto/record-room-collect.dto';
import { RentCycleService } from '../rent-cycle/rent-cycle.service';

@ApiTags('billing')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('billing')
export class BillingController {
  constructor(
    private readonly billing: BillingService,
    private readonly rentCycle: RentCycleService,
  ) {}

  @Get()
  @RequireAnyPermission(Permission.MANAGE_PAYMENTS, Permission.VIEW_FINANCE)
  @ApiOperation({
    summary:
      'Danh sách hóa đơn (lọc: propertyId, paymentStatus UNPAID|PAID, contractId)',
  })
  listAll(
    @Query('propertyId') propertyId?: string,
    @Query('paymentStatus') paymentStatus?: string,
    @Query('contractId') contractId?: string,
  ) {
    const ps =
      paymentStatus === 'PAID' || paymentStatus === 'UNPAID'
        ? (paymentStatus as PaymentStatus)
        : undefined;
    return this.billing.listFiltered({
      propertyId: propertyId?.trim() || undefined,
      paymentStatus: ps,
      contractId: contractId?.trim() || undefined,
    });
  }

  @Post()
  @RequirePermissions(Permission.MANAGE_PAYMENTS)
  @ApiOperation({ summary: 'Create monthly billing (total auto-calculated)' })
  create(@Body() dto: CreateBillingDto) {
    return this.billing.create(dto);
  }

  @Get('contract/:contractId')
  @RequireAnyPermission(Permission.MANAGE_PAYMENTS, Permission.VIEW_FINANCE)
  listForContract(@Param('contractId') contractId: string) {
    return this.billing.listByContract(contractId);
  }

  @Get('room/:roomId/collect-preview')
  @RequireAnyPermission(Permission.MANAGE_PAYMENTS, Permission.VIEW_FINANCE)
  @ApiOperation({
    summary: 'Xem trước thu tiền phòng (nợ + các kỳ hóa đơn chưa đủ)',
  })
  collectPreview(@Param('roomId') roomId: string) {
    return this.billing.collectPreviewForRoom(roomId);
  }

  @Post('room/:roomId/collect')
  @RequirePermissions(Permission.MANAGE_PAYMENTS)
  @ApiOperation({
    summary:
      'Thu tiền: trừ nợ (cũ trước), rồi các kỳ hóa đơn chưa đủ; hỗ trợ trả một phần',
  })
  collectForRoom(
    @Param('roomId') roomId: string,
    @Body() dto: RecordRoomCollectDto,
  ) {
    return this.billing.collectRoomPayment(roomId, dto);
  }

  @Post('property/:propertyId/generate-monthly')
  @RequirePermissions(Permission.MANAGE_PAYMENTS)
  @ApiOperation({
    summary:
      'Tạo hóa đơn kỳ cho các phòng đang thuê chưa có hóa đơn (tiền phòng; điện/nước bổ sung sau)',
  })
  generateMonthlyForProperty(
    @Param('propertyId') propertyId: string,
    @Query('year') yearStr?: string,
    @Query('month') monthStr?: string,
  ) {
    const year =
      yearStr != null && yearStr !== ''
        ? parseInt(yearStr, 10)
        : undefined;
    const month =
      monthStr != null && monthStr !== ''
        ? parseInt(monthStr, 10)
        : undefined;
    return this.rentCycle.generateMonthlyBillingsForProperty(
      propertyId,
      year,
      month,
    );
  }

  @Get(':id')
  @RequireAnyPermission(Permission.MANAGE_PAYMENTS, Permission.VIEW_FINANCE)
  @ApiOperation({ summary: 'Chi tiết hóa đơn kỳ + lịch sử thanh toán' })
  findOne(@Param('id') id: string) {
    return this.billing.findOne(id);
  }

  @Post(':id/pay')
  @RequirePermissions(Permission.MANAGE_PAYMENTS)
  @ApiOperation({ summary: 'Mark billing paid and append payment history' })
  pay(@Param('id') id: string, @Body() dto: RecordPaymentDto) {
    return this.billing.recordPayment(id, dto);
  }
}
