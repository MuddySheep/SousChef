/**
 * ICE Culinary AI Assistant - Express API Server
 *
 * This server provides the backend API for the MemMachine integration,
 * handling student chat, faculty insights, and curriculum management.
 */

// Load environment variables FIRST before any other imports
import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

// Import routes from ice-memmachine-complete
import apiRouter from './ice-memmachine-complete/api/routes/index.ts';
import { memMachineService } from './ice-memmachine-complete/services/memMachineService.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

// ============================================
// Middleware
// ============================================

// CORS configuration
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`${req.method} ${req.path} ${res.statusCode} ${duration}ms`);
  });
  next();
});

// ============================================
// Routes
// ============================================

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API routes
app.use('/api', apiRouter);

// ============================================
// Error Handling
// ============================================

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Global error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

// ============================================
// Server Startup
// ============================================

async function startServer() {
  try {
    // Check MemMachine health
    const memMachineHealthy = await memMachineService.healthCheck();
    if (memMachineHealthy) {
      console.log('MemMachine connection: healthy');
    } else {
      console.warn('MemMachine connection: unavailable (will retry on requests)');
    }

    // Start Express server
    app.listen(PORT, () => {
      console.log(`
╔════════════════════════════════════════════════════════════╗
║                                                            ║
║   ICE Culinary AI Assistant - API Server                   ║
║                                                            ║
║   Server running on: http://localhost:${PORT}                 ║
║   MemMachine URL: ${process.env.MEMMACHINE_URL || 'http://localhost:8080'}       ║
║                                                            ║
║   Endpoints:                                               ║
║     POST /api/chat           - Student chat with memory    ║
║     POST /api/insights/query - Faculty analytics           ║
║     GET  /api/insights/hangups - Common struggles          ║
║     GET  /api/insights/gaps/:courseId - Curriculum gaps    ║
║     POST /api/curriculum/:courseId/upload - Upload content ║
║     GET  /api/memory/status  - Health check                ║
║                                                            ║
╚════════════════════════════════════════════════════════════╝
      `);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully...');
  process.exit(0);
});

startServer();
