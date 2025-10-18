import { WalletService } from './WalletService';
import { CardService } from './CardService';
import { Payment } from './Payment';
import { AppError } from '../errors/AppError';
import { TRANS_STATUS, PAYMENT_GATEWAY, PAYMENT_METHOD, USER_ROLE } from '../types/dtos';
import { TicketPaymentService } from './TicketPaymentService';
import { Transaction } from '../models/transaction';
import { Coupon } from '../models/coupon';


export interface ChargeSuccessWebhookData {
    transactionId: string;
    reference: string;
    amount: number;
    gateway_fee: number;
    payment_gateway: PAYMENT_GATEWAY;
    payment_method: PAYMENT_METHOD;
    senderName: string;
    senderEmail: string;
    authorization?: any;
}

export interface ChargeFailedWebhookData {
    transactionId: string;
    payment_method: PAYMENT_METHOD;
    failure_reason: string;
}

export interface TransferSuccessWebhookData {
    transactionId: string;
    reference: string;
    amount: number;
    gateway_fee: number;
    payment_gateway: PAYMENT_GATEWAY;
}

export class WebhookService {
    static async chargeFailed(data: ChargeFailedWebhookData) {
        await Transaction.findByIdAndUpdate(
            { _id: data.transactionId },
            {
                // amount
                settlementAmount: 0,

                // transaction information
                settlementDate: new Date(),
                settlementStatus: TRANS_STATUS.FAILED,
                payment_method: data.payment_method,
                failureReason: data.failure_reason,
            }
        );
        return {
            message: "Transaction failed",
            status: false,
            data: null
        }
    };

    static async chargeSuccess(data: ChargeSuccessWebhookData) {

        const transaction = await Transaction.findOne({ _id: data.transactionId });
        if (!transaction) {
            throw new AppError('Transaction does not exist');
        };

        const reference = data.reference;
        const gateway_fee = Number(data.gateway_fee);
        const amountPaid = Number(data.amount);

        await Transaction.updateOne(
            { _id: data.transactionId },
            {
                gateway_fee,
                senderName: data.senderName,
                senderEmail: data.senderEmail,
                reference,
            }
        );

        const payment = new Payment();
        const verify = await payment.verifyTransaction(PAYMENT_GATEWAY.PAYSTACK, { reference, expectedAmount: transaction.amount, expectedCurrency: transaction.currency });

        if (verify.status === TRANS_STATUS.FAILED) {
            return await this.chargeFailed({
                transactionId: transaction.id,
                payment_method: data.payment_method,
                failure_reason: verify.reason
            });
        } else if (verify.status === TRANS_STATUS.PENDING) {
            return {
                message: "Transaction pending",
                status: false,
                data: null
            }
        }

        const transactionType = transaction.transactionType;

        switch (transactionType) {
            case 'TICKET_PURCHASE':
                if (transaction.metadata.couponUsage) {
                    const usage = transaction.metadata.couponUsage;
                    await Coupon.findOneAndUpdate(
                        { code: usage.code },
                        { $inc: { timesUsed: usage.quantity } }
                    );
                    // payment.coupon.usage.confirmed { couponId, transactionId, userId }
                };

                await TicketPaymentService.handleTicketPurchase({
                    ticketPaymentId: transaction.metadata.ticketPaymentId || "unknown",
                    transactionId: transaction.id,
                    reference,
                    recipientId: transaction.recipientId,
                    recipientRole: transaction.recipientRole,
                    recipientName: transaction.recipientName,
                    recipientEmail: transaction.recipientEmail,
                    settlementAmount: amountPaid,
                    amountPaid,
                    settlementCurrency: transaction.currency,
                });
                break;
            case 'WALLET_TOPUP':
                await WalletService.handleWalletTopup({
                    transactionId: transaction.id,
                    recipientId: transaction.recipientId,
                    recipientRole: transaction.recipientRole,
                    settlementAmount: amountPaid,
                });
                break;
            case 'CARD_TOKENIZATION':
                if ([PAYMENT_GATEWAY.FLUTTERWAVE, PAYMENT_GATEWAY.STRIPE].includes(data.payment_gateway)) {
                    throw new AppError('We only support card tokenization through Paystack for now', 400);
                }
                if (!data.authorization) {
                    throw new AppError('Authorization data is required for card tokenization', 400);
                }
                await CardService.handleCardTokenizationPaystack({
                    transactionId: transaction.id,
                    reference,
                    recipientId: transaction.recipientId,
                    recipientRole: transaction.recipientRole,
                    senderEmail: data.senderEmail,
                    settlementAmount: amountPaid,
                    authorization: data.authorization
                });
                break;
            default:
                throw new AppError(`Unknown transaction type: ${transactionType}`);
        }

        await Transaction.updateOne(
            { _id: data.transactionId },
            {
                settlementDate: new Date(),
                settlementStatus: TRANS_STATUS.SUCCESS
            }
        );
    };

    static async transferSuccess(data: TransferSuccessWebhookData) {
        const transaction = await Transaction.findOne({ _id: data.transactionId });
        if (!transaction) {
            throw new AppError('Transaction does not exist');
        };

        const reference = data.reference;
        const gateway_fee = data.gateway_fee;

        const payment = new Payment();
        const verify = await payment.verifyTransaction(PAYMENT_GATEWAY.PAYSTACK, { reference, expectedAmount: transaction.amount, expectedCurrency: transaction.currency });

        if (verify.status === TRANS_STATUS.FAILED) {
            return {
                message: "Transaction failed",
                status: false,
                data: null
            }
        } else if (verify.status === TRANS_STATUS.PENDING) {
            return {
                message: "Transaction pending",
                status: false,
                data: null
            }
        }

        const transactionType = transaction.transactionType;

        switch (transactionType) {
            case 'WALLET_WITHDRAWAL':
                await WalletService.handleWalletWithdrawal({
                    transactionId: transaction.id,
                    senderId: transaction.senderId!,
                    senderRole: transaction.senderRole!,
                });
                break;
            default:
                throw new AppError(`Unknown transaction type: ${transactionType}`);
        }
    }
};
