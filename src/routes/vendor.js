import express from 'express';
import { spClient } from '../client.js';

const router = express.Router();

router.get('/vendor-purchase-orders', async (req, res) => {
  try {
    const { sortOrder, nextToken } = req.query;

    const createdAfter = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)
      .toISOString();

    const query = {
      createdAfter,
      limit: 10
    };

    if (sortOrder) query.sortOrder = sortOrder;
    if (nextToken) query.nextToken = nextToken;

    const response = await spClient.callAPI({
      operation: 'getPurchaseOrders',
      endpoint: 'vendorOrders',
      query
    });

    res.json({
      status: 'success',
      count:
        response?.payload?.orders?.length ||
        response?.payload?.purchaseOrders?.length ||
        0,
      data: response
    });

  } catch (err) {
    res.status(err?.statusCode || 500).json({
      error: err.message,
      details: err.response?.data
    });
  }
});

export default router;