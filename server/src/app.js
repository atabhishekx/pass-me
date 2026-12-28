import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import { isCloudinaryConfigured } from './config/cloudinary.js';
import { isRazorpayConfigured } from './config/razorpay.js';
import { isEmailConfigured } from './services/emailService.js';
import authRoutes from './routes/authRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import registrationRoutes from './routes/registrationRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import ticketRoutes from './routes/ticketRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';
import { ApiError } from './utils/ApiError.js';

const app = express();

// Trust reverse proxy headers when deployed (Render, etc.)
app.set('trust proxy', 1);

// CORS configuration restricted to configured origins
app.use(
  cors({
    origin(origin, callback) {
      // Allow non-browser clients (Postman, curl, mobile apps) with no Origin header
      if (!origin || env.clientOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new ApiError(403, `Origin ${origin} is not allowed by CORS.`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// Body parsers with explicit size limits
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Health check & public metadata endpoint
app.get('/api/health', (_req, res) => {
  const dbStateMap = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };

  res.status(200).json({
    success: true,
    data: {
      app: env.appName,
      tagline: env.appTagline,
      institution: env.institutionName,
      environment: env.nodeEnv,
      database: dbStateMap[mongoose.connection.readyState] || 'unknown',
      integrations: {
        cloudinary: isCloudinaryConfigured ? 'configured' : 'not_configured',
        razorpay: isRazorpayConfigured ? 'configured' : 'not_configured',
        email: isEmailConfigured ? 'configured' : 'not_configured',
      },
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    },
  });
});

// API Routes (Phase 1 & Phase 2)
app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/registrations', registrationRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/tickets', ticketRoutes);
app.use('/api/admin', adminRoutes);

// 404 & Centralized Error Handling
app.use(notFound);
app.use(errorHandler);

export default app;
