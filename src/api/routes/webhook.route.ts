import { Router } from "express";
import {
  paystackWebhook,
  flutterwaveWebhook,
  stripeWebhook,
} from "../controllers/webhook.controller";
import {
  paystackWebhookVerifier,
  flutterwaveWebhookVerifier,
  stripeWebhookVerifier
} from "../../utils/webhookVerifier";
const router = Router();

/**
 * @swagger
 * tags:
 *   - name: Webhook
 *     description: Webhook endpoints
 */

/**
 * @swagger
 * /api/v1/payment/webhook/paystack/:
 *   post:
 *     summary: Paystack webhook endpoint
 *     tags: [Webhook]
 *     responses:
 *       200:
 *         description: Webhook received and processed
 *       401:
 *         description: Unauthorized - hash did not match
*/
router.post('/paystack/', paystackWebhookVerifier, paystackWebhook);

/**
 * @swagger
 * /api/v1/payment/webhook/flutterwave/:
 *   post:
 *     summary: Flutterwave webhook endpoint
 *     tags: [Webhook]
 *     responses:
 *       200:
 *         description: Webhook received and processed
 *       401:
 *         description: Unauthorized - hash did not match
 */
router.post('/flutterwave/', flutterwaveWebhookVerifier, flutterwaveWebhook);

/**
 * @swagger
 * /api/v1/payment/webhook/stripe/:
 *   post:
 *     summary: Stripe webhook endpoint
 *     tags: [Webhook]
 *     responses:
 *       200:
 *         description: Webhook received and processed
 *       401:
 *         description: Unauthorized - hash did not match
 */
router.post('/stripe/', stripeWebhookVerifier, stripeWebhook);

export default router;
