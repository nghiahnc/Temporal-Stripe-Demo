import fetch from 'node-fetch';
import { getDirectusAccessToken } from '../directus';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);


type DirectusResponse<T = any> = {
    data: T;
};

const DIRECTUS_URL = process.env.DIRECTUS_URL!;

async function authHeaders() {
    const token = await getDirectusAccessToken();
    return {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
    };
}


async function calcAmountFromBooking(bookingId: string) {
    const res = await fetch(
        `${DIRECTUS_URL}/items/bookings/${bookingId}`,
        { headers: await authHeaders() }
    );

    const json = (await res.json()) as DirectusResponse<{ total_amount: string }>;
    return json.data.total_amount;
}

async function calcTicketTypeFromBooking(bookingId: string) {
    const res = await fetch(
        `${DIRECTUS_URL}/items/bookings/${bookingId}?fields=ticket_type`,
        { headers: await authHeaders() }
    );

    const json = (await res.json()) as DirectusResponse<{ ticket_type: string }>;
    return json.data.ticket_type;
}

export async function createPayment(bookingId: string) {
    console.log('[Payment] create payment for booking', bookingId);

    const amount = await calcAmountFromBooking(bookingId);
    const ticketType = await calcTicketTypeFromBooking(bookingId);

    const res = await fetch(`${DIRECTUS_URL}/items/payments`, {
        method: 'POST',
        headers: await authHeaders(),
        body: JSON.stringify({
            booking: bookingId,
            status: 'PROCESSING',
            gateway: 'stripe',
            amount: amount,
            ticket_type: ticketType,
            idempotency_key: `payment-${bookingId}-${Date.now()}`,
        }),
    });

    const text = await res.text();
    console.log('[createPayment] raw response:', text);

    if (!res.ok) {
        throw new Error(`Directus error: ${text}`);
    }

    const json = JSON.parse(text);
    console.log('[createPayment] parsed response:', json);
    if (!json.data) {
        throw new Error('createPayment failed: data is null');
    }

    return json.data; 
}

export async function chargeStripe(paymentId: string) {
    console.log('[Stripe] charging payment', paymentId);

    const paymentRes = await fetch(
        `${DIRECTUS_URL}/items/payments/${paymentId}`,
        { headers: await authHeaders() }
    );

    const text = await paymentRes.text();  
    const json = JSON.parse(text);

    const payment = json.data;              

    const rawAmount = payment.amount; 
    const amount = Number(rawAmount);

    console.log(`[Stripe] charging amount: ${amount} VND`);

    if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error(`[Stripe] Invalid amount: ${rawAmount}`);
    }

    const intent = await stripe.paymentIntents.create({
        amount: amount * 100,
        currency: 'vnd',
        automatic_payment_methods: {
            enabled: true,
            allow_redirects: 'never', 
        },
        payment_method: 'pm_card_visa',
        confirm: true,
    });

    await fetch(`${DIRECTUS_URL}/items/payments/${paymentId}`, {
        method: 'PATCH',
        headers: await authHeaders(),
        body: JSON.stringify({
            status: intent.status === 'succeeded' ? 'PAID' : 'FAILED',
            stripe_intent_id: intent.id,
        }),
    });

    console.log('[Stripe] payment success ');
}



/**
 *  Confirm booking
 */
export async function confirmBooking(bookingId: string) {
    console.log('[Booking] CONFIRM booking', bookingId);

    await fetch(`${DIRECTUS_URL}/items/bookings/${bookingId}`, {
        method: 'PATCH',
        headers: await authHeaders(),
        body: JSON.stringify({
            status: 'CONFIRMED',
        }),
    });
}

/**
 *  Issue tickets
 */
export async function issueTickets(bookingId: string) {
    console.log('[Ticket] issuing tickets for booking', bookingId);

    const bookingRes = await fetch(
        `${DIRECTUS_URL}/items/bookings/${bookingId}`,
        { headers: await authHeaders() }
    );

    const bookingJson = (await bookingRes.json()) as DirectusResponse;
    const booking = bookingJson.data;

    const ticketTypeRes = await fetch(
        `${DIRECTUS_URL}/items/ticket_types/${booking.ticket_type}`,
        { headers: await authHeaders() }
    );

    const ticketTypeJson = (await ticketTypeRes.json()) as DirectusResponse;
    const ticketType = ticketTypeJson.data;

    // create ticket
    await fetch(`${DIRECTUS_URL}/items/tickets`, {
        method: 'POST',
        headers: await authHeaders(),
        body: JSON.stringify({
            booking: bookingId,
            ticket_type: booking.ticket_type,
            owner: booking.user,
            qr_code: `BOOKING:${bookingId}:${booking.ticket_type}:${ticketType.sold_quantity + 1}`,
            status: 'ISSUED',
        }),
    });

    // update sold quantity
    await fetch(`${DIRECTUS_URL}/items/ticket_types/${booking.ticket_type}`, {
        method: 'PATCH',
        headers: await authHeaders(),
        body: JSON.stringify({
            sold_quantity: ticketType.sold_quantity + 1,
        }),
    });

    console.log('[Ticket] issued successfully ');
}
