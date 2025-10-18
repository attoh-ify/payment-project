import dotenv from 'dotenv';
import Joi from 'joi';
import path from 'path';

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../../.env') });

// Define validation schema for environment variables
const envSchema = Joi.object({
  // App
  APP_NAME: Joi.string().default('payme'),
  APP_FRONTEND_URL: Joi.string().uri().default('http://localhost:5173'),

  // Server
  NODE_ENV: Joi.string().valid('development', 'production', 'test').default('development'),
  PORT: Joi.number().default(3000),
  SERVICE_NAME: Joi.string().required(),

  // MongoDB
  MONGODB_URI: Joi.string().required(),

  // AWS
  AWS_REGION: Joi.string().required(),
  AWS_ACCESS_KEY_ID: Joi.string().required(),
  AWS_SECRET_ACCESS_KEY: Joi.string().required(),
  AWS_S3_BUCKET: Joi.string().required(),
  AWS_SQS_QUEUE_URL: Joi.string().required(),

  // Authentication
  JWT_SECRET: Joi.string().required(),
  JWT_EXPIRES_IN: Joi.string().default('24h'),

  // Flutterwave
  FLUTTERWAVE_PUBLIC_KEY: Joi.string().required(),
  FLUTTERWAVE_SECRET_KEY: Joi.string().required(),
  FLUTTERWAVE_URL: Joi.string().required(),
  FLUTTERWAVE_HASH: Joi.string().required(),

  // Paystack
  PAYSTACK_SECRET_KEY: Joi.string().required(),
  PAYSTACK_URL: Joi.string().required(),
  PAYSTACK_PUBLIC_KEY: Joi.string().required(),

  // Stripe
  STRIPE_SECRET_KEY: Joi.string().required(),
  STRIPE_WEBHOOK_SECRET: Joi.string().required(),
  STRIPE_URL: Joi.string().required(),

  // WALLET
  WALLET_SECRET_KEY: Joi.string().required(),
  CENTRAL_WALLET_USER_ID: Joi.string().required(),

  // payme
  payme_ADMIN_ACCESS_KEY: Joi.string().required(),
  payme_USER_ID: Joi.string().required(),
  payme_PLATFORM_NAME: Joi.string().required(),
  payme_PLATFORM_EMAIL: Joi.string().required(),

  // RabbitMQ
  RABBITMQ_URL: Joi.string().uri().default('amqp://guest:guest@localhost:5672'),

  // KAFKA
  KAFKA_CLIENT_ID: Joi.string(),
  KAFKA_BROKERS: Joi.string(),
  KAFKA_GROUP_ID: Joi.string()
}).unknown();

// Validate env variables
const { value: env, error } = envSchema.validate(process.env);

if (error) {
  throw new Error(`Config validation error: ${error.message}`);
}

// Export validated config
export const config = {
  appName: env.APP_NAME,
  frontendUrl: env.APP_FRONTEND_URL,

  env: env.NODE_ENV,
  serviceName: env.SERVICE_NAME,
  port: parseInt(env.PORT, 10),

  mongodb: {
    uri: env.MONGODB_URI,
  },

  aws: {
    region: env.AWS_REGION,
    credentials: {
      accessKeyId: env.AWS_ACCESS_KEY_ID,
      secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
    },
    s3: {
      bucket: env.AWS_S3_BUCKET,
    },
    sqs: {
      queueUrl: env.AWS_SQS_QUEUE_URL,
    },
  },

  jwt: {
    secret: env.JWT_SECRET,
    expiresIn: env.JWT_EXPIRES_IN,
  },

  services: {
    gateway: env.GATEWAY_URL,
    user: env.USER_SERVICE_URL,
    event: env.EVENT_SERVICE_URL,
    notification: env.NOTIFICATION_SERVICE_URL,
    ai: env.AI_SERVICE_URL,
  },
  payment: {
    flutterwave: {
      publickey: env.FLUTTERWAVE_PUBLIC_KEY,
      secretkey: env.FLUTTERWAVE_SECRET_KEY,
      url: env.FLUTTERWAVE_URL,
      hash: env.FLUTTERWAVE_HASH,
    },
    paystack: {
      secretkey: env.PAYSTACK_SECRET_KEY,
      publickey: env.PAYSTACK_PUBLIC_KEY,
      url: env.PAYSTACK_URL,
    },
    stripe: {
      secretkey: env.STRIPE_SECRET_KEY,
      webhookSecret: env.STRIPE_WEBHOOK_SECRET,
      url: env.STRIPE_URL,
    },
  },
  wallet: {
    secretkey: env.WALLET_SECRET_KEY,
    central_user_id: env.CENTRAL_WALLET_USER_ID,
  },
  payme: {
    user_id: env.payme_USER_ID,
    platform_name: env.payme_PLATFORM_NAME,
    platform_email: env.payme_PLATFORM_EMAIL,
    admin_access_key: env.payme_ADMIN_ACCESS_KEY,
  },
  rabbitmq: {
    url: env.RABBITMQ_URL,
  },
  kafka: {
    brokers: env.KAFKA_BROKERS ? env.KAFKA_BROKERS.split(',') : [],
    clientId: `payme-${env.SERVICE_NAME}`,
    groupId: env.KAFKA_GROUP_ID
  },
};
