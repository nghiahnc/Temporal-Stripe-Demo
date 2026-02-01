import { proxyActivities } from '@temporalio/workflow';
import type * as activities from '../activities/payment.activity';


const {
  createPayment,
  chargeStripe,
  confirmBooking,
  issueTickets,
} = proxyActivities<typeof activities>({
  startToCloseTimeout: '1 minute',
});

export async function PaymentWorkflow(input: { bookingId: string }) {
  const { bookingId } = input;


  const payment = await createPayment(bookingId);


  await chargeStripe(payment.id);


  await confirmBooking(bookingId);


  await issueTickets(bookingId);

  return { status: 'SUCCESS' };
}
