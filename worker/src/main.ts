import { Worker } from '@temporalio/worker';
import * as activities from './activities/payment.activity';
import 'dotenv/config';

async function run() {
  const worker = await Worker.create({
    workflowsPath: require.resolve('./workflows/payment.workflow'),
    activities,
    taskQueue: 'payment-queue',
  });

  console.log('Worker started on taskQueue: payment-queue');
  await worker.run();
}

run();
