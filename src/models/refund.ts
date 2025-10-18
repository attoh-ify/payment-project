import mongoose, { Types, Document, Schema } from 'mongoose';
import { CURRENCY, REFUND_STATUS } from '../types/dtos';


export interface RefundShape {
    ticketPaymentId: string;
    originalTransactionId: string;
    refundAmount: number;
    currency: CURRENCY;
    initiatorId: string;
    status: REFUND_STATUS;
    reason: string;
    refundGatewayId: string;
    refundedAt: Date;
    createdAt?: Date;
    updatedAt?: Date;
}

export interface IRefund extends RefundShape, Document {
    _id: Types.ObjectId;
}

export const RefundSchema = new Schema<IRefund>(
    {
        ticketPaymentId: { type: String, ref: 'TicketPayment', required: true },
        originalTransactionId: { type: String, ref: 'Transaction', required: true },
        refundAmount: { type: Number, required: true },
        currency: {
            type: String,
            enum: Object.values(CURRENCY),
            required: true
        },
        initiatorId: { type: String, user: 'User', required: true },
        status: {
            type: String,
            enum: Object.values(REFUND_STATUS),
            required: true
        },
        reason: { type: String, required: true },
        refundGatewayId: { type: String, required: true },
        refundedAt: { type: Date, default: Date.now },
    },
    {
        timestamps: true,
        toJSON: { virtuals: true },
        toObject: { virtuals: true },
    }
);

export const Refund = mongoose.model<IRefund>('Refund', RefundSchema);
