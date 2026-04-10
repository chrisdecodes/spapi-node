import express from 'express';
import { spClient } from '../client.js';

const router = express.Router();

/**
 * Create Report
 */
router.post('/createreport', async (req, res) => {
  try {
    const { reportType, marketplaceIds, dataStartTime, dataEndTime, reportOptions } = req.body;

    const body = { reportType, marketplaceIds };

    if (dataStartTime) body.dataStartTime = dataStartTime;
    if (dataEndTime) body.dataEndTime = dataEndTime;
    if (reportOptions) body.reportOptions = reportOptions;

    const response = await spClient.callAPI({
      operation: 'createReport',
      endpoint: 'reports',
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

/**
 * Get Reports
 */
router.get('/', async (req, res) => {
  try {
    const {
      reportTypes,
      processingStatuses,
      marketplaceIds,
      pageSize = 10,
      createdSince,
      createdUntil,
      nextToken
    } = req.query;

    if (!reportTypes && !nextToken) {
      return res.status(400).json({
        error: "Either 'reportTypes' or 'nextToken' is required"
      });
    }

    const query = { pageSize };

    if (reportTypes) query.reportTypes = reportTypes.split(',');
    if (processingStatuses) query.processingStatuses = processingStatuses.split(',');
    if (marketplaceIds) query.marketplaceIds = marketplaceIds.split(',');
    if (createdSince) query.createdSince = createdSince;
    if (createdUntil) query.createdUntil = createdUntil;
    if (nextToken) query.nextToken = nextToken;

    const response = await spClient.callAPI({
      operation: 'getReports',
      endpoint: 'reports',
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

/**
 * Get Report Document
 */
router.get('/documents/:reportDocumentId', async (req, res) => {
  try {
    const { reportDocumentId } = req.params;

    const response = await spClient.callAPI({
      operation: 'getReportDocument',
      endpoint: 'reports',
      path: { reportDocumentId }
    });

    res.json(response);

  } catch (err) {
    res.status(err?.statusCode || 500).json({
      error: err.message,
      details: err.response?.data
    });
  }
});

export default router;