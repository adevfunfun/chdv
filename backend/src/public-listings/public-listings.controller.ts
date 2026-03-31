import { Controller, Get, Param } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator';
import { PublicListingsService } from './public-listings.service';

@ApiTags('public')
@Controller('public')
export class PublicListingsController {
  constructor(private readonly listings: PublicListingsService) {}

  @Public()
  @Get('rooms')
  @ApiOperation({ summary: 'Marketing site: available & public rooms' })
  rooms() {
    return this.listings.list();
  }

  @Public()
  @Get('rooms/:id')
  @ApiOperation({ summary: 'Marketing site: one public room (detail page)' })
  roomDetail(@Param('id') id: string) {
    return this.listings.roomById(id);
  }
}
