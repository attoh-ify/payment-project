import { Router } from "express";
import {
  findAllIncomeCostPaginated,
} from "../controllers/income-cost.controller";
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();
router.use(authMiddleware);
/**
 * @swagger
 * tags:
 *   - name: IncomeCost
 *     description: Track income and expenses
 */

/**
 * @swagger
 * /api/v1/payment/income-cost/:
 *   get:
 *     summary: Get a paginated list of income and cost entries
 *     tags: [IncomeCost]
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
 *         description: List retrieved successfully
 *       500:
 *         description: Server error while fetching list
 */
router.get('/', findAllIncomeCostPaginated);

export default router;
