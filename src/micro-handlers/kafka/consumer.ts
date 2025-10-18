import { Consumer, Kafka } from "kafkajs"
import { config } from "../../config"
import { logger } from "../../utils/logger"

let connection: Kafka
let consumer: Consumer

export async function startUserKafkaConsumer(): Promise<void> {
  try {
    connection = new Kafka({
      clientId: config.kafka.clientId,
      brokers: config.kafka.brokers,
    })

    consumer = connection.consumer({
      groupId: config.kafka.groupId,
    })

    await consumer.connect()

    // Subscribe to relevant topics
    await consumer.subscribe({
      topics: [
        "user.organizer.details.request",
      ],
      fromBeginning: false,
    })

    await consumer.run({
      partitionsConsumedConcurrently: 3,
      autoCommitInterval: 5000,
      eachMessage: async ({ topic, partition, message }) => {
        if (!message) return

        const key = message.key?.toString() ?? null
        const value = message.value?.toString() ?? null

        if (!value) {
          logger.error("No message content provided")
          return
        }

        try {
          const messageData = JSON.parse(value)

          switch (topic) {
            case "user.organizer.details.request":
              await handleOrganizerDetailsRequest(messageData, key)
              break

            default:
              logger.info(`Unhandled message from topic ${topic}:`, messageData)
          }
        } catch (parseError) {
          logger.error("Failed to parse message:", parseError)
        }
      },
    })

    logger.info("🚀 Kafka Consumer is running on user topics")
  } catch (err) {
    logger.error("❌ Failed to start Kafka consumer", err)
  }
}

async function handleOrganizerDetailsRequest(
  messageData: any,
  key: string | null
): Promise<void> {
  const { userId, correlationId } = messageData

  if (!userId) {
    logger.error("No userId provided in request")
    await sendResponse(
      "user.organizer.details.response",
      {
        error: "No userId provided in request",
        correlationId,
      },
      correlationId
    )
    return
  }

  try {

    await sendResponse(
      "user.organizer.details.response",
      {
        // payload data
        correlationId,
      },
      correlationId
    )
  } catch (error) {
    logger.error("Error fetching organizer details:", error)
    await sendResponse(
      "user.organizer.details.response",
      {
        error: "Failed to fetch organizer details",
        correlationId,
      },
      correlationId
    )
  }
}

async function sendResponse(
  topic: string,
  data: any,
  key?: string
): Promise<void> {
  try {
    const producer = connection.producer()
    await producer.connect()

    await producer.send({
      topic,
      messages: [
        {
          key: key || null,
          value: JSON.stringify(data),
          timestamp: Date.now().toString(),
        },
      ],
    })

    await producer.disconnect()
    logger.info(`Response sent to topic ${topic}:`, { key, data })
  } catch (error) {
    logger.error(`Failed to send response to topic ${topic}:`, error)
  }
}

// Graceful shutdown
export async function stopUserKafkaConsumer(): Promise<void> {
  try {
    if (consumer) {
      await consumer.disconnect()
      logger.info("Kafka consumer disconnected")
    }
  } catch (error) {
    logger.error("Error stopping Kafka consumer:", error)
  }
}

// Handle process termination
process.on("SIGINT", stopUserKafkaConsumer)
process.on("SIGTERM", stopUserKafkaConsumer)