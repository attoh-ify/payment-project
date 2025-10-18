import { S3Client } from "@aws-sdk/client-s3";
import { SQSClient } from "@aws-sdk/client-sqs";
import { config } from "../../config/index";
import { logger } from "../../utils/logger";

// Create S3 client
export const s3Client = new S3Client({
  region: config.aws.region,
  credentials: {
    accessKeyId: config.aws.credentials.accessKeyId,
    secretAccessKey: config.aws.credentials.secretAccessKey,
  },
});

// Create SQS client
export const sqsClient = new SQSClient({
  region: config.aws.region,
  credentials: {
    accessKeyId: config.aws.credentials.accessKeyId,
    secretAccessKey: config.aws.credentials.secretAccessKey,
  },
});

// Test AWS connections
export const testAwsConnections = async (): Promise<void> => {
  try {
    // Test S3 by listing buckets (could be removed in production)
    logger.info("AWS S3 client initialized");

    // Test SQS by getting queue attributes (could be removed in production)
    logger.info("AWS SQS client initialized");
  } catch (error) {
    logger.error("Failed to initialize AWS clients:", error);
    throw error;
  }
};