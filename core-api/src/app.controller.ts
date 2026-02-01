import { Controller, Post, Body } from '@nestjs/common';
import { TemporalService } from './temporal.service';

@Controller('booking')
export class AppController {
    constructor(private temporalService: TemporalService) { }
    @Post('pay')
    async pay(@Body() dto: { bookingId: string }) {
        console.log('[API] /pay called', dto.bookingId);

        await this.temporalService.startPayment(dto.bookingId);

        return { status: 'PROCESSING' };
    }

}
