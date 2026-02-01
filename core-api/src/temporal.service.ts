import { Injectable } from '@nestjs/common';
import { Client } from '@temporalio/client';
@Injectable()
export class TemporalService {
    constructor(private readonly client: Client) { }

    async startPayment(bookingId: string) {
        console.log('[TEMPORAL CLIENT] startPayment', bookingId);

        try {
            await this.client.workflow.start('PaymentWorkflow', {
                taskQueue: 'payment-queue',
                args: [bookingId],
                workflowId: `payment-${bookingId}`,
            });
        } catch (err: any) {
            if (err.name === 'WorkflowExecutionAlreadyStartedError') {
                console.log('[TEMPORAL CLIENT] already started', bookingId);
                return;
            }
            throw err;
        }
    }
}
