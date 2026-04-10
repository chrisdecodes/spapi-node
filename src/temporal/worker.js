import { Worker } from '@temporalio/worker';
import * as activities from './activities.js';
import { fileURLToPath } from 'url';

async function run() {
  // Step 1: Register Workflows and Activities with the Worker and connect to the Temporal server.
  const worker = await Worker.create({
    workflowsPath: fileURLToPath(new URL('./workflows.js', import.meta.url)),
    activities,
    taskQueue: 'datakiosk-task-queue',
  });
  
  // Step 2: Start accepting tasks on the `datakiosk-task-queue` queue
  console.log('Temporal Worker is starting...');
  await worker.run();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
