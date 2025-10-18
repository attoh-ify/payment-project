import { Router } from 'express';
import {
  findAllCardsPaginated,
  payWithCard,
  cardById,
  removeCard,
  addCardCheckout,
} from '../controllers/card.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();
router.use(authMiddleware);

/**
 * @swagger
 * tags:
 *   - name: Cards
 *     description: Manage user cards and wallet funding
 */

/**
 * @swagger
 * /api/v1/payment/card/:
 *   get:
 *     summary: Get a paginated list of active cards
 *     tags: [Cards]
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
 *         description: List of user cards
 *       400:
 *         description: Failed to fetch cards
 */
router.get('/', findAllCardsPaginated);

/** @swagger
 * /api/v1/payment/card/{cardId}/:
 *   get:
 *     summary: Get a single card by ID
 *     tags: [Cards]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: cardId
 *         required: true
 *         schema:
 *           type: string
 *         description: Card ID
 *     responses:
 *       200:
 *         description: Card retrieved successfully
 *       400:
 *         description: Failed to retrieve card
 */
router.get('/:cardId/', cardById);

/**
 * @swagger
 * /api/v1/payment/card/{cardId}/:
 *   delete:
 *     summary: Delete a card by ID
 *     tags: [Cards]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: cardId
 *         required: true
 *         schema:
 *           type: string
 *         description: Card ID to delete
 *     responses:
 *       200:
 *         description: Card deleted successfully
 *       400:
 *         description: Failed to delete card
 */
router.delete('/:cardId/', removeCard);

/**
 * @swagger
 * /api/v1/payment/card/fund-wallet/:
 *   post:
 *     summary: Fund wallet using a saved card
 *     tags: [Cards]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - purpose
 *               - cardId
 *               - amount
 *             properties:
 *               purpose:
 *                 type: string
 *                 enum: [TICKET_PURCHASE, WALLET_TOPUP, WALLET_WITHDRAWAL]
 *               cardId:
 *                 type: string
 *                 description: ID of the saved card
 *               amount:
 *                 type: number
 *                 description: Amount to fund the wallet with
 *     responses:
 *       200:
 *         description: Wallet funded successfully
 *       400:
 *         description: Failed to fund wallet
 */
router.post('/fund-wallet/', payWithCard);

/**
 * @swagger
 * /api/v1/payment/card/add-card-checkout-url/:
 *   post:
 *     summary: Generate add-card checkout URL
 *     tags: [Cards]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: false
 *     responses:
 *       200:
 *         description: Add card checkout URL generated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 url:
 *                   type: string
 *                   example: "https://addcard.example.com/xyz456"
 */
router.post('/add-card-checkout-url/', addCardCheckout);

export default router;
