import { Router } from "express";
import {
  generateFlutterwaveSDKRef,
  disbursement,
  adminDisbursement,
  findAllTransactionsPaginated,
  resolveBankAccount,
  getBankList
} from "../controllers/transaction.controller";
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();
router.use(authMiddleware);

/**
 * @swagger
 * tags:
 *   - name: Transactions
 *     description: Transactions and payment processing endpoints
 */

/**
 * @swagger
 * /api/v1/payment/transaction/flutterwave/sdk/generate-reference/:
 *   get:
 *     summary: Generate Flutterwave SDK payment reference for user
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Generated Flutterwave reference
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 reference:
 *                   type: string
 *                   example: "FLW123456789"
 */
router.get('/flutterwave/sdk/generate-reference/', generateFlutterwaveSDKRef);

/**
 * @swagger
 * /api/v1/payment/transaction/disbursement/:
 *   post:
 *     summary: User Disbursement 
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - userId
 *               - userRole
 *               - userName
 *               - userEmail
 *               - reason
 *               - amount
 *               - currency
 *               - beneficiaryId
 *               - userPin
 *             properties:
 *               userId:
 *                 type: string
 *               userRole:
 *                 type: string
 *                 enum: [ORGANIZER, USER, PLATFORM, STAFF]
 *               userName:
 *                 type: string
 *               userEmail:
 *                 type: string
 *               reason:
 *                 type: string
 *               amount:
 *                 type: number
 *               currency:
 *                 type: string
 *                 enum: [NGN, USD]
 *               beneficiaryId:
 *                 type: string
 *               userPin:
 *                 type: string
 *     responses:
 *       200:
 *         description: Withdrawal was successful
 */
router.post('/disbursement/', disbursement);

/**
 * @swagger
 * /api/v1/payment/transaction/admin/disbursement/:
 *   post:
 *     summary: User Disbursement 
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - userId
 *               - userRole
 *               - userName
 *               - reason
 *               - amount
 *               - currency
 *             properties:
 *               userId:
 *                 type: string
 *               userRole:
 *                 type: string
 *                 enum: [ORGANIZER, USER, PLATFORM, STAFF]
 *               userName:
 *                 type: string
 *               reason:
 *                 type: string
 *               amount:
 *                 type: number
 *               currency:
 *                 type: string
 *                 enum: [NGN, USD]
 *               accountNumber:
 *                 type: string
 *               accountName:
 *                 type: string
 *               bankCode:
 *                 type: string
 *               stripeAccountId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Withdrawal was successful
 */
router.post('/admin/disbursement/', adminDisbursement);

/**
 * @swagger
 * /api/v1/payment/transaction/:
 *   get:
 *     summary: List paginated transactions
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: skip
 *         schema:
 *           type: integer
 *         description: Number of transactions to skip
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *         description: Number of transactions to return
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [CREDIT, DEBIT]
 *         description: Filter by transaction type
 *     responses:
 *       200:
 *         description: Paginated list of transactions
 */
router.get('/', findAllTransactionsPaginated);

/**
 * @swagger
 * /api/v1/payment/transaction/bank/resolve-account/:
 *   post:
 *     summary: Resolve bank account details
 *     tags: [Transactions]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - accountNumber
 *               - bankCode
 *             properties:
 *               accountNumber:
 *                 type: string
 *               bankCode:
 *                 type: string
 *     responses:
 *       200:
 *         description: Bank account resolved
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 accountName:
 *                   type: string
 *                   example: "John Doe"
 */
router.post('/bank/resolve-account/', resolveBankAccount);

/**
 * @swagger
 * /api/v1/payment/transaction/bank/:
 *   get:
 *     summary: Get list of banks
 *     tags: [Transactions]
 *     responses:
 *       200:
 *         description: List of banks
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   bankCode:
 *                     type: string
 *                   bankName:
 *                     type: string
 */
router.get('/bank/', getBankList);

export default router;
