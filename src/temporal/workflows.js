import { proxyActivities, sleep, log } from '@temporalio/workflow';

const { 
  createDataKioskQuery, 
  getQueryStatus, 
  getDocumentInfo, 
  downloadAndStoreFile 
} = proxyActivities({
  startToCloseTimeout: '10 minutes',
  retry: {
    initialInterval: '5s',
    backoffCoefficient: 2,
    maximumInterval: '1 minute',
  }
});

/**
 * Data Kiosk Sync Workflow
 */
export async function dataKioskWorkflow() {
  log.info('Workflow started: Data Kiosk Sync');

  // 1. Create Query
  const createResponse = await createDataKioskQuery();
  const queryId = createResponse.queryId;
  
  if (!queryId) {
    throw new Error('No queryId returned from SP-API');
  }

  log.info(`Query created`, { queryId });

  // 2. Poll Status with a maximum limit (e.g., 60 minutes)
  let status = 'IN_QUEUE';
  let queryInfo;
  let attempts = 0;
  const MAX_ATTEMPTS = 60; // 60 minutes max wait

  while (status !== 'DONE' && status !== 'FATAL' && status !== 'CANCELLED') {
    if (attempts >= MAX_ATTEMPTS) {
      throw new Error(`Workflow timed out waiting for Query ${queryId} to complete.`);
    }

    attempts++;
    log.info(`Polling status... attempt ${attempts}`, { queryId, currentStatus: status });
    
    await sleep('1 minute');
    queryInfo = await getQueryStatus(queryId);
    status = queryInfo.processingStatus;
  }
  
  // 3. Handle Terminal Statuses
  if (status === 'FATAL') {
    const errorDetails = queryInfo.error_document_metadata || 'No additional details';
    log.error(`Query failed with FATAL status`, { queryId, errorDetails });
    throw new Error(`Data Kiosk Query ${queryId} failed (FATAL). Check logs for details.`);
  }

  if (status === 'CANCELLED') {
    log.warn(`Query was cancelled`, { queryId });
    return { queryId, status: 'CANCELLED' };
  }

  // 4. Handle Success (DONE)
  log.info(`Query successful`, { queryId, dataDocumentId: queryInfo.dataDocumentId });
  
  const dataDocumentId = queryInfo.dataDocumentId;
  const documentInfo = await getDocumentInfo(dataDocumentId);
  const { documentUrl } = documentInfo;

  // 5. Download
  log.info(`Download starting`, { dataDocumentId });
  const filePath = await downloadAndStoreFile(documentUrl, dataDocumentId);
  
  log.info(`Sync complete!`, { queryId, filePath });

  return { 
    queryId, 
    dataDocumentId, 
    filePath,
    completedAt: new Date().toISOString()
  };
}
