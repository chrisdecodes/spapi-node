import { Connection, Client } from '@temporalio/client';
import { dataKioskWorkflow } from './workflows.js';

export async function scheduleDataKioskCron(intervalMinutes = 10) {
  try {
    const connection = await Connection.connect();
    const client = new Client({ connection });

    const workflowId = 'datakiosk-sync-cron';
    const cronSchedule = `*/${intervalMinutes} * * * *`;

    console.log(`Scheduling Data Kiosk cron every ${intervalMinutes} minutes...`);

    const handle = await client.workflow.start(dataKioskWorkflow, {
      taskQueue: 'datakiosk-task-queue',
      workflowId: workflowId,
      cronSchedule: cronSchedule,
    });

    console.log(`Scheduled workflow with ID: ${handle.workflowId}`);
    return handle.workflowId;
  } catch (err) {
    if (err.name === 'WorkflowExecutionAlreadyStartedError') {
      console.log('Cron job is already running/scheduled.');
      return 'datakiosk-sync-cron';
    }
    throw err;
  }
}
