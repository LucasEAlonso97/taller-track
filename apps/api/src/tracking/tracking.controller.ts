import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';

import { Public } from '../auth/decorators/public.decorator';
import { ThrottlerBehindProxyGuard } from '../auth/guards/throttler-behind-proxy.guard';

import { RespondQuoteDto } from './dto/respond-quote.dto';
import { TrackingService } from './tracking.service';

@Controller('tracking')
export class TrackingController {
  constructor(private readonly trackingService: TrackingService) {}

  @Public()
  @Get(':token')
  getTracking(
    @Param('token', new ParseUUIDPipe())
    token: string,
  ) {
    return this.trackingService.findByToken(token);
  }

  @Public()
  @UseGuards(ThrottlerBehindProxyGuard)
  @Post(':token/quote-response')
  @HttpCode(200)
  respondQuote(
    @Param('token', new ParseUUIDPipe())
    token: string,

    @Body()
    body: RespondQuoteDto,
  ) {
    return this.trackingService.respondQuote(token, body);
  }
}
