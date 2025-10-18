import { Router } from "express";
import {
  createPin,
  updatePin,
  updatePinRetries,
  verifyPin,
} from "../controllers/pin.controller";
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();
router.use(authMiddleware);

/**
 * @swagger
 * tags:
 *   - name: Pin
 *     description: User PIN management
 */

/**
 * @swagger
 * /api/v1/payment/pin/:
 *   post:
 *     summary: Create a new PIN for the user
 *     tags: [Pin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - pin
 *               - walletId
 *             properties:
 *               pin:
 *                 type: string
 *                 example: "1234"
 *               walletId:
 *                 type: string
 *     responses:
 *       201:
 *         description: PIN created successfully
 *       400:
 *         description: Bad request
 */
router.post('/', createPin);

/**
 * @swagger
 * /api/v1/payment/pin/:
 *   patch:
 *     summary: Update an existing PIN
 *     tags: [Pin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - oldPin
 *               - newPin
 *               - walletId
 *             properties:
 *               oldPin:
 *                 type: string
 *                 example: "1234"
 *               newPin:
 *                 type: string
 *                 example: "5678"
 *               walletId:
 *                 type: string
 *                 format: uuid
 *     responses:
 *       201:
 *         description: PIN updated successfully
 *       400:
 *         description: Invalid old PIN or update failed
 */
router.patch('/', updatePin);

/**
 * @swagger
 * /api/v1/payment/pin/update-retries/:
 *   patch:
 *     summary: Reset the user's PIN retry counter
 *     tags: [Pin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - walletId
 *             properties:
 *               walletId:
 *                 type: string
 *                 format: uuid
 *     responses:
 *       201:
 *         description: Retry counter reset successfully
 *       400:
 *         description: Failed to reset retry counter
 */
router.patch('/update-retries/', updatePinRetries);

/**
 * @swagger
 * /api/v1/payment/pin/verify/:
 *   post:
 *     summary: Verify a user's PIN
 *     tags: [Pin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - pin
 *               - walletId
 *             properties:
 *               pin:
 *                 type: string
 *                 example: "1234"
 *               walletId:
 *                 type: string
 *                 format: uuid
 *     responses:
 *       201:
 *         description: PIN verified successfully
 *       400:
 *         description: Incorrect PIN or verification failed
 */
router.post('/verify/', verifyPin);

export default router;
