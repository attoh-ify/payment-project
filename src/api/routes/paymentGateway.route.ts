import { Router } from "express";
import {
  findAllPaymentGatewaysPaginated,
  addPaymentGateway,
  removePaymentGateway,
  updatePaymentGateway,
} from "../controllers/paymentGateway.controller";
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();
router.use(authMiddleware);

/**
 * @swagger
 * tags:
 *   - name: PaymentGateway
 *     description: Manage payments gateways
 */

/**
 * @swagger
 * /api/v1/payment/paymentGateway/:
 *   get:
 *     summary: Get paginated list of PaymentGateways
 *     tags: [PaymentGateway]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: skip
 *         schema:
 *           type: integer
 *         description: Number of records to skip
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *         description: Number of records to return
 *     responses:
 *       200:
 *         description: List of PaymentGateways
 *       400:
 *         description: Failed to fetch PaymentGateways
 */
router.get('/', findAllPaymentGatewaysPaginated);

/**
 * @swagger
 * /api/v1/payment/paymentGateway/:
 *   post:
 *     summary: Add Payment Gateway
 *     tags: [PaymentGateway]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - credentials
 *               - defaultForCurrency
 *               - feeStructure
 *               - url
 *             properties:
 *               name:
 *                 type: string
 *                 enum: [PAYSTACK, FLUUTERWAVE, STRIPE]
 *               credentials:
 *                 type: object
 *                 required:
 *                   - publicKey
 *                   - secretKey
 *                 properties:
 *                   publicKey:
 *                     type: string
 *                   secretKey:
 *                     type: string
 *                   webhookSecret:
 *                     type: string
 *               defaultForCurrency:
 *                 type: string
 *                 enum: [NGN, USD]
 *               feeStructure:
 *                 type: object
 *                 required:
 *                   - percentage
 *                   - fixed
 *                   - cap
 *                 properties:
 *                   percentage:
 *                     type: number
 *                   fixed:
 *                     type: number
 *                   cap:
 *                     type: number
 *               url:
 *                 type: string
 *     responses:
 *       200:
 *         description: Payment Gateway added
 */
router.post('/', addPaymentGateway);

/**
 * @swagger
 * /api/v1/payment/paymentGateway/:
 *   put:
 *     summary: Update Payment Gateway
 *     tags: [PaymentGateway]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - paymentGatewayId
 *             properties:
 *               paymentGatewayId:
 *                 type: string
 *               credentials:
 *                 type: object
 *                 required:
 *                   - publicKey
 *                   - secretKey
 *                 properties:
 *                   publicKey:
 *                     type: string
 *                   secretKey:
 *                     type: string
 *                   webhookSecret:
 *                     type: string
 *               defaultForCurrency:
 *                 type: string
 *                 enum: [NGN, USD]
 *               feeStructure:
 *                 type: object
 *                 required:
 *                   - percentage
 *                   - fixed
 *                   - cap
 *                 properties:
 *                   percentage:
 *                     type: number
 *                   fixed:
 *                     type: number
 *                   cap:
 *                     type: number
 *               url:
 *                 type: string
 *     responses:
 *       200:
 *         description: Payment Gateway added
 */
router.put('/', updatePaymentGateway);

/**
 * @swagger
 * /api/v1/payment/paymentGateway/:
 *   delete:
 *     summary: Remove Payment Gateway
 *     tags: [PaymentGateway]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - paymentGatewayId
 *             properties:
 *               paymentGatewayId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Payment Gateway added
 */
router.delete('/', removePaymentGateway);

export default router;
