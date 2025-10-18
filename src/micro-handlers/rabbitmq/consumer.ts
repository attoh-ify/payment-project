import amqp from "amqplib";
import { config } from "../../config";
import dotenv from "dotenv";
import { logger } from "../../utils/logger";
import { CouponService } from "../../services/CouponService";

dotenv.config();

const QUEUE_NAMES = ["coupon.create"];
let connection: ReturnType<typeof amqp.connect> extends Promise<infer Conn>
  ? Conn
  : never;

export async function startPaymentRPCServer(): Promise<void> {
  try {
    connection = await amqp.connect(config.rabbitmq.url);
    const channel = await connection.createChannel();

    await channel.assertQueue(QUEUE_NAMES[0], { durable: false });

    // Consume from coupon.create
    channel.consume(QUEUE_NAMES[0], async (msg) => {
      if (!msg) return;
      const { userId, code, discountType, discountValue, currency, startDate, endDate, eventId, collectionId, usageLimit, isActive } = JSON.parse(msg.content.toString());
     
      if (!userId) {
        logger.error("No userId provided in RPC request");
        channel.sendToQueue(
          msg.properties.replyTo,
          Buffer.from(
            JSON.stringify({
              error: "No userId provided in RPC request"
            })
          ),
          { correlationId: msg.properties.correlationId }
        );
        channel.ack(msg); 
        return;
      }

      const coupon = await CouponService.createCoupon(userId, code, discountType, discountValue, currency, startDate, endDate, eventId, collectionId, usageLimit, isActive)
      channel.sendToQueue(
        msg.properties.replyTo,
        Buffer.from(JSON.stringify({ coupon })),
        { correlationId: msg.properties.correlationId }
      );
      channel.ack(msg);
    });

    logger.info("🚀 Consumers are running on payment queues");
  } catch (err) {
    logger.error("❌ Failed to start payment consumer", err);
  }
}