import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { EventsController } from './events/events.controller';
import { BookingController } from './booking/booking.controller';
import { TicketsController } from './tickets/tickets.controller';
import { TicketsTypeController } from './ticketstype/ticketType.controller';
@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true, // cho process.env dùng ở mọi nơi
        }),
    ],
    controllers: [
        EventsController,
        BookingController,
        TicketsController,
        TicketsTypeController,
    ],
})
export class AppModule { }
