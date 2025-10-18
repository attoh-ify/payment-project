import { Request, Response, NextFunction } from "express";
import { WebhookService } from "../../services/WebhookService";
import { PAYMENT_GATEWAY, PAYMENT_METHOD } from "../../types/dtos";
import { FlwTemp } from "../../models/flwtemp";
import { AppError } from "../../errors/AppError";


// Paystack webhook handler
export const paystackWebhook = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    const eventBody = req.paystackEvent;

    try {
        const data = eventBody.data;
        const transactionId = data.metadata.transactionId;
        const reference = data.reference;
        const amount = data.amount;
        const gateway_fee = data.fees;
        const payment_gateway = PAYMENT_GATEWAY.PAYSTACK;
        const payment_method = PAYMENT_METHOD.BANK_TRANSFER;  // placeholder, adjust later
        const senderName = "";
        const senderEmail = "";
        switch (eventBody.event) {
            case "charge.success":
                await WebhookService.chargeSuccess({
                    transactionId,
                    reference,
                    amount,
                    gateway_fee,
                    payment_gateway,
                    payment_method,
                    senderName,
                    senderEmail,
                    authorization: data.authorization
                });
                res.sendStatus(200);
                return;
            case "transfer.success":
                await WebhookService.transferSuccess({
                    transactionId,
                    reference,
                    amount,
                    gateway_fee,
                    payment_gateway,
                });
                res.sendStatus(200);
                return;
            default:
                console.log("Unhandled Paystack event type", eventBody.event);
                res.sendStatus(400);
        }
    } catch (error) {
        next(error);
    }
};

// Flutterwave webhook handler
export const flutterwaveWebhook = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    const data = req.flutterwaveEvent;

    try {
        const reference = data.txRef;
        const temp = await FlwTemp.findOne({ reference });

        if (!temp) {
            throw new AppError('FlwTemp does not exist');
        };

        const transactionId = temp.transactionId;
        const amount = data.amount;
        const gateway_fee = data.fees;
        const payment_gateway = PAYMENT_GATEWAY.FLUTTERWAVE;
        const payment_method = PAYMENT_METHOD.BANK_TRANSFER;  // placeholder, adjust later
        const senderName = "";
        const senderEmail = "";
        switch (data['event.type']) {
            case 'CARD_TRANSACTION':
            case 'USSD_TRANSACTION':
            case 'ACCOUNT_TRANSACTION':
            case 'BANK_TRANSFER_TRANSACTION':
                await WebhookService.chargeSuccess({
                    transactionId,
                    reference,
                    amount,
                    gateway_fee,
                    payment_gateway,
                    payment_method,
                    senderName,
                    senderEmail,
                    authorization: data.authorization
                });
                res.sendStatus(200);
                return;
            default:
                console.log("Unhandled Paystack event type", data['event.type']);
                res.sendStatus(400);
        }
    } catch (error) {
        next(error);
    }
};

// Stripe webhook handler
export const stripeWebhook = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    const { type, data } = req.stripeEvent;

    try {
        const { object } = data;
        const transactionId = object.metadata.transactionId;
        const reference = object.payment_intent;
        const amount = Number(object.amount_total);
        const gateway_fee = 0;
        const payment_gateway = PAYMENT_GATEWAY.STRIPE;
        const payment_method = PAYMENT_METHOD.BANK_TRANSFER;  // placeholder, adjust later
        const senderName = "";
        const senderEmail = "";
        switch (type) {
            case "checkout.session.completed":
                await WebhookService.chargeSuccess({
                    transactionId,
                    reference,
                    amount,
                    gateway_fee,
                    payment_gateway,
                    payment_method,
                    senderName,
                    senderEmail,
                    authorization: data.authorization
                });
                res.sendStatus(200);
                return;
            default:
                console.log("Unhandled Stripe event type", type);
                res.sendStatus(400);
        }
    } catch (error) {
        next(error);
    }
};
