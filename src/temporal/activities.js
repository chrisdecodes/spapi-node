import axios from 'axios';
import fs from 'fs-extra';
import path from 'path';

const BASE_URL = process.env.API_BASE_URL || 'http://localhost:3000';

export async function createDataKioskQuery() {
  try {
    const response = await axios.post(`${BASE_URL}/datakiosk/create-query`);
    return response.data;
  } catch (err) {
    throw new Error(`Failed to create query: ${err.response?.data?.error || err.message}`);
  }
}

export async function getQueryStatus(queryId) {
  try {
    const response = await axios.get(`${BASE_URL}/datakiosk/queries/${queryId}`);
    return response.data;
  } catch (err) {
    throw new Error(`Failed to check status for ${queryId}: ${err.message}`);
  }
}

export async function getDocumentInfo(documentId) {
  try {
    const response = await axios.get(`${BASE_URL}/datakiosk/getdocument/${documentId}`);
    return response.data;
  } catch (err) {
    throw new Error(`Failed to get document ${documentId}: ${err.message}`);
  }
}

export async function downloadAndStoreFile(documentUrl, documentId) {
  const downloadPath = path.join(process.cwd(), 'downloads');
  await fs.ensureDir(downloadPath);
  
  const filePath = path.join(downloadPath, `${documentId}.json.gz`);
  
  try {
    const response = await axios({
      method: 'get',
      url: documentUrl,
      responseType: 'stream',
      timeout: 30000 // 30s timeout for download
    });

    const writer = fs.createWriteStream(filePath);
    response.data.pipe(writer);

    return new Promise((resolve, reject) => {
      writer.on('finish', () => {
        console.log(`Successfully saved: ${filePath}`);
        resolve(filePath);
      });
      writer.on('error', (err) => {
        fs.remove(filePath); // Cleanup partial file
        reject(err);
      });
    });
  } catch (err) {
    throw new Error(`Download failed for ${documentId}: ${err.message}`);
  }
}
