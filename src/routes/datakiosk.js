import express from 'express';
import { spClient } from '../client.js';
import fs from 'fs';
import { scheduleDataKioskCron } from '../temporal/client.js';

const router = express.Router();

/**
 * ✅ Verify Data Kiosk Access
 */
router.get('/verify', async (req, res) => {
  try {
    const response = await spClient.callAPI({
      api_path: '/dataKiosk/2023-11-15/queries',
      method: 'POST',
      body: {
        query: "{ analytics_vendorAnalytics_2024_09_30 { manufacturingView(startDate: \"2024-01-01\", endDate: \"2024-01-01\", aggregateBy: DAY, currencyCode: \"USD\") { startDate } } }"
      },
      options: {
        raw_result: true
      }
    });

    if (response.statusCode === 202) {
      return res.json({
        status: 'Authorized',
        message: 'Data Kiosk access is working correctly.'
      });
    }

    res.json({
      status: 'Error',
      code: response.statusCode,
      details: response.body
    });

  } catch (err) {
    if (err?.statusCode === 403) {
      return res.json({
        status: 'Unauthorized',
        message: 'Data Kiosk role missing',
        details: err.response?.data
      });
    }

    res.status(500).json({ error: err.message });
  }
});

// create query
router.post('/query', async (req, res) => {
  try {
    const { query, paginationToken } = req.body;

    const body = { query };
    if (paginationToken) body.paginationToken = paginationToken;

    const response = await spClient.callAPI({
      api_path: '/dataKiosk/2023-11-15/queries',
      method: 'POST',
      body
    });

    res.json(response);

  } catch (err) {
    res.status(err?.statusCode || 500).json({
      error: err.message,
      details: err.response?.data
    });
  }
});

// list queries
router.get('/queries', async (req, res) => {
  try {
    const { pageSize, processingStatuses, paginationToken } = req.query;

    const query = {};

    if (pageSize) query.pageSize = pageSize;
    if (processingStatuses) {
      query.processingStatuses = processingStatuses.split(',');
    }
    if (paginationToken) query.paginationToken = paginationToken;

    const response = await spClient.callAPI({
      api_path: '/dataKiosk/2023-11-15/queries',
      method: 'GET',
      query
    });

    res.json(response);

  } catch (err) {
    res.status(err?.statusCode || 500).json({
      error: err.message,
      details: err.response?.data
    });
  }
});

// get document
router.get('/getdocument/:documentId', async (req, res) => {
  try {
    const { documentId } = req.params;

    const response = await spClient.callAPI({
      api_path: `/dataKiosk/2023-11-15/documents/${documentId}`,
      method: 'GET'
    });

    res.json(response);

  } catch (err) {
    res.status(err?.statusCode || 500).json({
      error: err.message,
      details: err.response?.data
    });
  }
});


// create vendor analytics query (from graphql file)
router.post('/create-query', async (req, res) => {
  try {
    const query = fs.readFileSync('./queries/cross_v3.graphql', 'utf-8');

    const response = await spClient.callAPI({
      api_path: '/dataKiosk/2023-11-15/queries',
      method: 'POST',
      body: { query }
    });

    res.json(response);

  } catch (err) {
    res.status(err?.statusCode || 500).json({
      error: err.message
    });
  }
});

// check query status
router.get('/queries/:queryId', async (req, res) => {
  try {
    const { queryId } = req.params;

    const queryInfo = await spClient.callAPI({
      api_path: `/dataKiosk/2023-11-15/queries/${queryId}`,
      method: 'GET'
    });

    // Handle FATAL case
    if (
      queryInfo.processingStatus === 'FATAL' &&
      queryInfo.errorDocumentId
    ) {
      const errorDoc = await spClient.callAPI({
        api_path: `/dataKiosk/2023-11-15/documents/${queryInfo.errorDocumentId}`,
        method: 'GET'
      });

      queryInfo.error_document_metadata = errorDoc;
    }

    res.json(queryInfo);

  } catch (err) {
    res.status(err?.statusCode || 500).json({
      error: err.message
    });
  }
});

/**
 * 🚀 Start Temporal Cron Job
 */
router.post('/start-cron', async (req, res) => {
  try {
    const { interval } = req.body; // e.g., 5 or 10
    const workflowId = await scheduleDataKioskCron(interval || 5);
    res.json({ message: 'Cron job scheduled successfully', workflowId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * 🛑 Stop Temporal Cron Job
 */
router.post('/stop-cron', async (req, res) => {
  try {
    const { Connection, Client } = await import('@temporalio/client');
    const connection = await Connection.connect();
    const client = new Client({ connection });
    
    const handle = client.workflow.getHandle('datakiosk-sync-cron');
    await handle.terminate('Stopped by user');
    
    res.json({ message: 'Cron job stopped successfully' });
  } catch (err) {
    if (err.name === 'NotFoundError') {
      return res.status(404).json({ error: 'Cron job not found or already stopped' });
    }
    res.status(500).json({ error: err.message });
  }
});

export default router;
