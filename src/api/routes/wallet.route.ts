import { Router } from "express";
import {
  getOrCreateWallet,
  generateWalletTopUpCheckout,
} from "../controllers/wallet.controller";
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();
router.use(authMiddleware);

/**
 * @swagger
 * tags:
 *   - name: Wallet
 *     description: Manage user wallets
 */

/**
 * @swagger
 * /api/v1/payment/wallet/:
 *   post:
 *     summary: Get or create a wallet for the logged-in user
 *     tags: [Wallet]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: false
 *     responses:
 *       200:
 *         description: Wallet found or created successfully
 *       401:
 *         description: Unauthorized
 */
router.post('/', getOrCreateWallet);

/**
 * @swagger
 * /api/v1/payment/wallet/topup/:
 *   post:
 *     summary: Generate wallet topup checkout URL
 *     tags: [Wallet]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - amount
 *               - currency
 *               - payment_gateway
 *             properties:
 *               amount:
 *                 type: number
 *               currency:
 *                 type: string
 *                 enum: [NGN, USD]
 *               payment_gateway:
 *                 type: string
 *                 enum: [PAYSTACK, FLUTTERWAVE, STRIPE]
 *     responses:
 *       200:
 *         description: Checkout URL generated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 url:
 *                   type: string
 *                   example: "https://checkout.example.com/abc123"
 */
router.post('/topup/', generateWalletTopUpCheckout);

export default router;
