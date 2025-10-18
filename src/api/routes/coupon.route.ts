import { Router } from "express";
import {
  createCoupon,
  findAllCouponsPaginated,
  couponById,
  deleteCoupon,
  updateCoupon,
  deactivateCoupon,
  couponsStat,
} from "../controllers/coupon.controller";
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();
router.use(authMiddleware);

/**
 * @swagger
 * /api/v1/payment/coupons/:
 *   post:
 *     summary: Create a new coupon
 *     tags: [Coupons]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *              type: object
 *              required:
 *                - code
 *                - discountType
 *                - discountValue
 *                - startDate
 *                - endDate
 *              properties:
 *                collectionId:
 *                  type: string
 *                  nullable: true
 *                eventId:
 *                  type: string
 *                code:
 *                  type: string
 *                discountType:
 *                  type: string
 *                  enum: [percentage, amount]
 *                discountValue:
 *                  type: number
 *                currency:
 *                  type: string
 *                  enum: [NGN, USD]
 *                usageLimit:
 *                  type: number
 *                  nullable: true
 *                startDate:
 *                  type: string
 *                  format: date-time
 *                endDate:
 *                  type: string
 *                  format: date-time
 *                isActive:
 *                  type: boolean
 *     responses:
 *       201:
 *         description: Coupon created successfully
 */
router.post('/', createCoupon);

/**
 * @swagger
 * /api/v1/payment/coupons/:
 *   get:
 *     summary: Get a list of coupons
 *     tags: [Coupons]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: eventId
 *         schema:
 *           type: string
 *       - in: query
 *         name: collectionId
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of coupons
 */
router.get('/', findAllCouponsPaginated);

/**
 * @swagger
 * /api/v1/payment/coupons/{couponId}/:
 *   get:
 *     summary: Get coupon by ID
 *     tags: [Coupons]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: couponId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Coupon details
 */
router.get('/:couponId/', couponById);

/**
 * @swagger
 * /api/v1/payment/coupons/{couponId}/:
 *   delete:
 *     summary: Delete a coupon
 *     tags: [Coupons]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: code
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Coupon deleted
 */
router.delete('/:couponId/', deleteCoupon);

/**
 * @swagger
 * /api/v1/payment/coupons/{couponId}/:
 *   put:
 *     summary: Update a coupon
 *     tags: [Coupons]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: code
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - couponId
 *             properties:
 *               couponId:
 *                 type: string
 *               code:
 *                 type: string
 *               discountValue:
 *                 type: number
 *               usageLimit:
 *                 type: number
 *                 nullable: true
 *               startDate:
 *                 type: string
 *                 format: date-time
 *               endDate:
 *                 type: string
 *                 format: date-time
 *               isActive:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Coupon updated
 */
router.put('/:couponId', updateCoupon);

/**
 * @swagger
 * /api/v1/payment/coupons/{couponId}/deactivate/:
 *   post:
 *     summary: Deactivate a coupon
 *     tags: [Coupons]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: couponId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Coupon deactivated
 */
router.post('/:couponId/deactivate/', deactivateCoupon);

/**
 * @swagger
 * /api/v1/payment/coupons/stats/:
 *   get:
 *     summary: Get coupon statistics
 *     tags: [Coupons]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Coupon statistics
 */
router.get('/stats/', couponsStat);

export default router;
