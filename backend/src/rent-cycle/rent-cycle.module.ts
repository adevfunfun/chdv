import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { RentCycleService } from './rent-cycle.service';

@Module({
  imports: [PrismaModule],
  providers: [RentCycleService],
  exports: [RentCycleService],
})
export class RentCycleModule {}
