import { Module } from '@nestjs/common';
import { RentCycleModule } from '../rent-cycle/rent-cycle.module';
import { PropertiesController } from './properties.controller';
import { PropertiesService } from './properties.service';

@Module({
  imports: [RentCycleModule],
  controllers: [PropertiesController],
  providers: [PropertiesService],
  exports: [PropertiesService],
})
export class PropertiesModule {}
