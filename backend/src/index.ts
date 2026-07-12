// backend/src/index.ts
import express from 'express';
import cors from 'cors';
import * as dotenv from 'dotenv';
import importRouter from './routes/import';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS for frontend requests
app.use(cors({
  origin: '*', // For development, allow all origins.
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Set body parser size limit to 10MB to handle larger CSV datasets
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Health Check Endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', time: new Date() });
});

// Register routers
app.use('/api', importRouter);

// Start server bound explicitly to all interfaces for cross-origin / docker routing compatibility
app.listen(Number(PORT), '0.0.0.0', () => {
  console.log(`GrowEasy Lead Importer API Server running on port ${PORT}`);
  console.log(`Vortex Core Stack Engine active on port: ${PORT}`);
});