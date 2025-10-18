import { QueueService } from "../services/QueueService";
import { logger } from "./logger";

const queueService = QueueService.getInstance();

// Initialize queue connection
queueService.connect().catch((err) => {
    logger.error("Failed to connect to RabbitMQ:", err);
});

// Helper function to publish events with error handling
export const publishEvent = async (
    routingKey: string,
    payload: unknown,
    context: string
) => {
    try {
        await queueService.publish(routingKey, payload);
        logger.info(`Published event: ${routingKey} for ${context}`);
    } catch (error) {
        logger.error(
            `Failed to publish event: ${routingKey} for ${context}`,
            error
        );
        // Don't throw error to avoid breaking main flow
    }
};