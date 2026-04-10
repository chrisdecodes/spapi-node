import { SellingPartner } from 'amazon-sp-api';

export const spClient = new SellingPartner({
  region: process.env.REGION,
  refresh_token: process.env.REFRESH_TOKEN,
  options: {
    auto_request_tokens: true,
    auto_request_throttled: true,
    debug_log: false
  }
});