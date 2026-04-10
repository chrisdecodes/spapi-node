import 'dotenv/config';
import express from 'express';

import vendorRoutes from './routes/vendor.js';
import reportsRoutes from './routes/reports.js';
import datakioskRoutes from './routes/datakiosk.js';

const app = express();
app.use(express.json());

// Routes
app.use('/vendor', vendorRoutes);
app.use('/reports', reportsRoutes);
app.use('/datakiosk', datakioskRoutes);

app.get('/', (req, res) => {
  res.send('SP API Node Service Running 🚀');
});

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Error: Port ${PORT} is already in use. Try killing the existing process or using a different port.`);
    process.exit(1);
  } else {
    console.error('Server error:', err);
  }
});