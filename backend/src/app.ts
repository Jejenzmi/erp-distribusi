import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import path from 'path';

import routes from './routes';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { auditLogger } from './middleware/audit';
import logger from './utils/logger';
import prisma from './config/database';

const app = express();
const PORT = process.env.PORT || 5000;

// ===========================================
// SECURITY & MIDDLEWARE
// ===========================================
app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN || '*', credentials: true }));
app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Rate limiting
const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'),
  max: parseInt(process.env.RATE_LIMIT_MAX || '100'),
  message: 'Terlalu banyak permintaan, coba lagi nanti',
});
app.use('/api/', limiter);

// Logging
app.use(morgan('combined', {
  stream: { write: (message) => logger.info(message.trim()) },
}));

// Static files (uploads)
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

// ===========================================
// ROUTES
// ===========================================
app.use('/api', auditLogger, routes);

// Health check
app.get('/health', (_req, res) => {
  res.json({
    status: 'UP',
    service: 'ERP Distribution API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

// ===========================================
// START SERVER
// ===========================================
const startServer = async () => {
  try {
    await prisma.$connect();
    logger.info('✅ Database terhubung');

    app.listen(PORT, () => {
      logger.info(`🚀 ERP Distribution API berjalan di port ${PORT}`);
      logger.info(`📌 Environment: ${process.env.NODE_ENV}`);
      logger.info(`🔗 Health check: http://localhost:${PORT}/health`);
    });
  } catch (error) {
    logger.error('❌ Gagal menghubungkan ke database:', error);
    process.exit(1);
  }
};

startServer();

export default app;
