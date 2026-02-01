import { Controller, Post, Body } from '@nestjs/common';
import { Client, Connection } from '@temporalio/client';
import fetch from 'node-fetch';
import { getDirectusAccessToken } from '../directus';

@Controller('booking')
export class BookingController {

    @Post('holdticket')
    async holdTicket(@Body() payload: any) {
        // payload: { eventId, userId, ticketTypeId, quantity }

        const token = await getDirectusAccessToken();
        const quantity = payload.quantity ?? 1;

        const price = await totalAmount(payload.ticketTypeId);
        const totalAmountValue = price * quantity;

        const res = await fetch(`${process.env.DIRECTUS_URL}/items/bookings`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
                status: 'HOLDING',
                user: payload.userId,
                event: payload.eventId,
                total_amount: totalAmountValue,
                ticket_type: payload.ticketTypeId,
            }),
        });

        const json = (await res.json()) as any;

        return {
            id: json.data.id,
        };
    }

 
    @Post('pay')
    async pay(@Body() body: any) {
        const { bookingId } = body;

        const connection = await Connection.connect({
            address: process.env.TEMPORAL_ADDRESS!,
        });

        const client = new Client({ connection });

        await client.workflow.start('PaymentWorkflow', {
            taskQueue: 'payment-queue',
            workflowId: `payment-${bookingId}`,
            args: [{ bookingId }],
        });

        return { status: 'PROCESSING' };
    }
}


async function totalAmount(ticketTypeId: string) {
    const token = await getDirectusAccessToken();

    const res = await fetch(
        `${process.env.DIRECTUS_URL}/items/ticket_types/${ticketTypeId}`,
        {
            headers: {
                Authorization: `Bearer ${token}`,
            },
        }
    );

    const json = (await res.json()) as any;
    return json.data.price;

 
}

