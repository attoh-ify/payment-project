import { Router } from "express";
import {
  initiateTicketPayment,
  storeTicketPrice,
} from "../controllers/ticketPayment.controller";
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();
router.use(authMiddleware);

/**
 * @swagger
 * tags:
 *   - name: TicketPayemnts
 *     description: Manage gateway payments
 */

/**
 * @swagger
 * /api/v1/payment/ticketPayment/ticket-purchase-initiate/:
 *   post:
 *     summary: Initiate a ticket payment
 *     tags: [TicketPayemnts]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *              type: object
 *              required:
 *                - guestId
 *                - geustEmail
 *                - eventId
 *                - organizerId
 *                - ticketDetails
 *                - paymentMethodDetails
 *                - isGroupPurchase
 *                - successCallbackUrl
 *                - failureCallbackUrl
 *                - returnWalletPaymentLink
 *              properties:
 *                guestId:
 *                  type: string
 *                  format: uuid
 *                geustEmail:
 *                  type: string
 *                eventId:
 *                  type: string
 *                organizerId:
 *                  type: string
 *                  format: uuid
 *                ticketDetails:
 *                  type: object
 *                  required:
 *                    - ticketTypeId
 *                    - quantity
 *                    - unitPrice
 *                  properties:
 *                    ticketTypeId:
 *                      type: string
 *                      format: uuid
 *                    quantity:
 *                      type: number
 *                    unitPrice:
 *                      type: number
 *                    couponCode:
 *                      type: string
 *                paymentMethodDetails:
 *                  type: object
 *                  required:
 *                    - payment_gateway
 *                    - cardToken
 *                    - currency
 *                  properties:
 *                    payment_gateway:
 *                      type: string
 *                      enum: [PAYSTACK, FLUUTERWAVE, STRIPE]
 *                    cardToken:
 *                      type: string
 *                    currency:
 *                      type: string
 *                      enum: [NGN, USD]
 *                isGroupPurchase:
 *                  type: boolean
 *                groupMembersEmails:
 *                  type: array
 *                  items:
 *                    type: string
 *                registrationIds:
 *                  type: array
 *                  items:
 *                    type: string
 *                    format: uuid
 *                successCallbackUrl:
 *                  type: string
 *                failureCallbackUrl:
 *                  type: string
 *                returnWalletPaymentLink:
 *                  type: boolean
 *     responses:
 *       200:
 *         description: Ticket payment initiated
 */
router.post('/ticket-purchase-initiate/', initiateTicketPayment);

/**
 * @swagger
 * /api/v1/payment/ticketPayment/ticket-price/:
 *   post:
 *     summary: Store Event ticket price
 *     tags: [TicketPayemnts]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - ticketId
 *               - price
 *               - baseCurrency
 *             properties:
 *               ticketId:
 *                 type: string
 *                 format: uuid
 *               price:
 *                 type: number
 *               baseCurrency:
 *                 type: string
 *                 enum: [NGN, USD]
 *     responses:
 *       200:
 *         description: Ticket payment initiated
 */
router.post('/ticket-price/', storeTicketPrice);

export default router;
