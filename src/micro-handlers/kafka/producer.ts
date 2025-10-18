import { Kafka, Producer, ProducerRecord } from 'kafkajs';
import { logger } from '../../utils/logger';
import { config } from '../../config/index';

class KafkaProducer {
  private kafka: Kafka;
  private producer: Producer;
  private isConnected: boolean = false;

  constructor() {
    this.kafka = new Kafka({
      clientId: config.kafka.clientId,
      brokers: config.kafka.brokers,
    });
    this.producer = this.kafka.producer({
      allowAutoTopicCreation: true,
      transactionTimeout: 30000,
    });
  }

  async connect(): Promise<void> {
    try {
      await this.producer.connect();
      this.isConnected = true;
      logger.info('Kafka Producer connected successfully');
    } catch (error) {
      logger.error('Failed to connect Kafka Producer:', error);
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    try {
      await this.producer.disconnect();
      this.isConnected = false;
      logger.info('Kafka Producer disconnected');
    } catch (error) {
      logger.error('Failed to disconnect Kafka Producer:', error);
      throw error;
    }
  }

  async sendMessage(topic: string, message: any, key?: string): Promise<void> {
    if (!this.isConnected) {
      await this.connect();
    }

    try {
      const record: ProducerRecord = {
        topic,
        messages: [
          {
            key: key || null,
            value: JSON.stringify(message),
            timestamp: Date.now().toString(),
          },
        ],
      };

      await this.producer.send(record);
      logger.info(`Message sent to topic ${topic}:`, { key, message });
    } catch (error) {
      logger.error(`Failed to send message to topic ${topic}:`, error);
      throw error;
    }
  }

  // Event-specific methods
  async publishEventCreated(eventData: any): Promise<void> {
    await this.sendMessage('event.created', {
      eventId: eventData.eventId,
      organizerId: eventData.organizerId,
      collectionId: eventData.collectionId,
      title: eventData.title,
      eventType: eventData.eventType,
      timestamp: new Date().toISOString(),
    }, eventData.eventId);
  }

  async publishEventPublished(eventData: any): Promise<void> {
    await this.sendMessage('event.published', {
      eventId: eventData.eventId,
      organizerId: eventData.organizerId,
      title: eventData.title,
      startDateTime: eventData.startDateTime,
      endDateTime: eventData.endDateTime,
      timestamp: new Date().toISOString(),
    }, eventData.eventId);
  }

  async publishEventUpdated(eventData: any): Promise<void> {
    await this.sendMessage('event.updated', {
      eventId: eventData.eventId,
      organizerId: eventData.organizerId,
      updatedFields: eventData.updatedFields,
      timestamp: new Date().toISOString(),
    }, eventData.eventId);
  }

  async publishEventCancelled(eventData: any): Promise<void> {
    await this.sendMessage('event.cancelled', {
      eventId: eventData.eventId,
      organizerId: eventData.organizerId,
      reason: eventData.reason,
      timestamp: new Date().toISOString(),
    }, eventData.eventId);
  }

  // User Service requests
  async requestOrganizerDetails(organizerId: string, correlationId: string): Promise<void> {
    await this.sendMessage('user.organizer.details.request', {
      organizerId,
      correlationId,
      timestamp: new Date().toISOString(),
    }, organizerId);
  }

  // AI Service requests
  async requestAIDescription(requestData: any): Promise<void> {
    await this.sendMessage('ai.generate.description.request', {
      eventId: requestData.eventId,
      organizerId: requestData.organizerId,
      prompt: requestData.prompt,
      correlationId: requestData.correlationId,
      timestamp: new Date().toISOString(),
    }, requestData.correlationId);
  }

  async requestAIImage(requestData: any): Promise<void> {
    await this.sendMessage('ai.generate.image.request', {
      eventId: requestData.eventId,
      imageType: requestData.imageType,
      prompt: requestData.prompt,
      correlationId: requestData.correlationId,
      timestamp: new Date().toISOString(),
    }, requestData.correlationId);
  }

  async requestAIFullEvent(requestData: any): Promise<void> {
    await this.sendMessage('ai.generate.full_event.request', {
      organizerId: requestData.organizerId,
      prompt: requestData.prompt,
      correlationId: requestData.correlationId,
      timestamp: new Date().toISOString(),
    }, requestData.correlationId);
  }

  // Location Service requests
  async requestLocationResolution(requestData: any): Promise<void> {
    await this.sendMessage('location.address.resolve.request', {
      eventId: requestData.eventId,
      venueAddress: requestData.venueAddress,
      correlationId: requestData.correlationId,
      timestamp: new Date().toISOString(),
    }, requestData.correlationId);
  }

  // File Storage Service requests
  async requestFileUpload(requestData: any): Promise<void> {
    await this.sendMessage('file.upload.from_service.request', {
      fileData: requestData.fileData,
      fileName: requestData.fileName,
      contentType: requestData.contentType,
      folderPath: requestData.folderPath,
      correlationId: requestData.correlationId,
      timestamp: new Date().toISOString(),
    }, requestData.correlationId);
  }

  // Analytics Service events
  async publishAnalyticsEvent(eventType: string, data: any): Promise<void> {
    await this.sendMessage(`analytics.${eventType}`, {
      ...data,
      timestamp: new Date().toISOString(),
    });
  }

  // Notification Service requests
  async requestNotification(notificationData: any): Promise<void> {
    await this.sendMessage('notification.send.request', {
      type: notificationData.type,
      recipients: notificationData.recipients,
      template: notificationData.template,
      data: notificationData.data,
      correlationId: notificationData.correlationId,
      timestamp: new Date().toISOString(),
    }, notificationData.correlationId);
  }
}

export const kafkaProducer = new KafkaProducer();