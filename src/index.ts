import express from "express";
import { config } from "./config/index";
import { logger } from "./utils/logger";
import { connectDatabase } from "./data/mongodb";
import { setupMiddleware } from "./api/middleware";
import { Request, Response, NextFunction } from "express";
import { setupSwagger } from "./api/swagger";
import { testAwsConnections } from "./integrations/aws";
import { setupRoutes } from "./api/routes/index";
import { errorHandler, notFoundHandler } from "@payme/shared-lib";
import rateLimit from "express-rate-limit";
import useragent from "express-useragent";

const startServer = async () => {
  try {
    // Create Express app
    const app = express();

    app.set("trust proxy", 'loopback');

    // Rate limiter
    const limiter = rateLimit({
      windowMs: 15 * 60 * 1000, // 15 minutes
      max: 100,
    });

    app.use(limiter);
    app.use(useragent.express());

    // Set up middleware
    setupMiddleware(app);

    // Set up API routes
    setupRoutes(app);

    // Set up Swagger documentation
    setupSwagger(app);

    app.use(notFoundHandler as unknown as (req: Request, res: Response, next: NextFunction) => void);
    app.use(errorHandler as unknown as (err: any, req: Request, res: Response, next: NextFunction) => void);

    // Connect to MongoDB
    await connectDatabase();

    // Test AWS connections
    await testAwsConnections();

    // Start server
    app.listen(config.port, () => {
      logger.info(
        `${config.serviceName} service running on port ${config.port}`
      );
      logger.info(
        `API Documentation available at http://localhost:${config.port}/api-docs`
      );
    });
  } catch (error) {
    logger.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();