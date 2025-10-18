import { Router } from "express";
import {
  addBeneficiary,
  findAllBeneficiariesPaginated,
  beneficiaryById,
  removeBeneficiary,
} from "../controllers/beneficiary.controller";
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();
router.use(authMiddleware);

/**
 * @swagger
 * tags:
 *   - name: Beneficiaries
 *     description: Manage user beneficiaries
 */

/**
 * @swagger
 * /api/v1/payment/beneficiary/:
 *   post:
 *     summary: Add a new beneficiary
 *     tags: [Beneficiaries]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - accountNumber
 *               - bankCode
 *               - bankName
 *             properties:
 *               accountNumber:
 *                 type: string
 *                 example: "0123456789"
 *               bankCode:
 *                 type: string
 *                 example: "001"
 *               bankName:
 *                 type: string
 *                 example: "First Bank"
 *     responses:
 *       201:
 *         description: Beneficiary added successfully
 *       400:
 *         description: Invalid input or failed to add beneficiary
 */
router.post('/', addBeneficiary);

/**
 * @swagger
 * /api/v1/payment/beneficiary/:
 *   get:
 *     summary: Get paginated list of beneficiaries
 *     tags: [Beneficiaries]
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
 *         description: List of beneficiaries
 *       400:
 *         description: Failed to fetch beneficiaries
 */
router.get('/', findAllBeneficiariesPaginated);

/**
 * @swagger
 * /api/v1/payment/beneficiary/{beneficiaryId}/:
 *   get:
 *     summary: Get a single beneficiary by ID
 *     tags: [Beneficiaries]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: beneficiaryId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the beneficiary
 *     responses:
 *       200:
 *         description: Beneficiary found
 *       400:
 *         description: Beneficiary not found or error
 */
router.get('/:beneficiaryId/', beneficiaryById);

/**
 * @swagger
 * /api/v1/payment/beneficiary/{beneficiaryId}/:
 *   delete:
 *     summary: Delete a beneficiary by ID
 *     tags: [Beneficiaries]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: beneficiaryId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID of the beneficiary to delete
 *     responses:
 *       200:
 *         description: Beneficiary deleted successfully
 *       400:
 *         description: Failed to delete beneficiary
 */
router.delete('/:beneficiaryId/', removeBeneficiary);

export default router;