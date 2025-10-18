import amqp, { Channel, Options, ChannelModel } from 'amqplib';
import { config } from '../config';

export class QueueService {
  private static instance: QueueService;
  private connection: ChannelModel | null = null;
  private channel: Channel | null = null;
  private readonly url: string =
    config.rabbitmq.url;

  private constructor() {}

  public static getInstance(): QueueService {
    if (!QueueService.instance) {
      QueueService.instance = new QueueService();
    }
    return QueueService.instance;
  }

  public async connect(): Promise<void> {
    if (!this.connection) {
      this.connection = await amqp.connect(this.url);
      this.channel = await this.connection?.createChannel();
      this.channel.assertExchange("payment.events", "topic", { durable: true });
    }
  }

  public async publish(
    routingKey: string,
    payload: unknown,
    options: Options.Publish = { persistent: true }
  ): Promise<void> {
    if (!this.channel) {
      await this.connect();
    }

    const message = Buffer.from(JSON.stringify(payload));

    const sent = this.channel?.publish("payment.events", routingKey, message);

    if (!sent) {
      console.warn(
        `[RabbitMQ] Message to queue "${routingKey}" may have been dropped.`
      );
    }
  }

  public async close(): Promise<void> {
    try {
      await this.channel?.close();
      await this.connection?.close();
    } catch (err) {
      console.error("[RabbitMQ] Error during close:", err);
    } finally {
      this.channel = null;
      this.connection = null;
    }
  }
}