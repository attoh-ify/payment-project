import express, { Application, Request } from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { logger } from "../../utils/logger";

export const setupMiddleware = (app: Application): void => {
  // Basic middleware
  app.use(express.json({
    verify: (req: Request, res, buf: Buffer, encoding: string) => {
      if (req.originalUrl.startsWith('/api/v1/payment/webhook/stripe')) {
        req.rawBody = buf;
      }
    },
    limit: "10mb"
  }));
  app.use(express.urlencoded({ extended: true, limit: "10mb" }));

  // Security middleware
  app.use(helmet());
  app.use(cors());

  // Rate limiting
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use(limiter);

  // Request logging middleware
  app.use((req, res, next) => {
    const start = Date.now();
    res.on("finish", () => {
      const duration = Date.now() - start;
      const log = `${req.method} ${req.originalUrl} ${res.statusCode} - ${duration}ms`;
      if (res.statusCode >= 400) {
        logger.warn(log);
      } else {
        logger.http(log);
      }
    });
    next();
  });
};