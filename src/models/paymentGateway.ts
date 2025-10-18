import mongoose, { Types, Document, Schema } from 'mongoose';
import { CURRENCY, PAYMENT_GATEWAY } from '../types/dtos';


export interface PaymentGatewayShape {
    name: PAYMENT_GATEWAY;
    credentials: {
        publicKey: string;
        secretKey: string;
        webhookSecret?: string;
    };
    isActive: boolean;
    defaultForCurrency?: CURRENCY;
    feeStructure: {
        percentage: number;
        fixed: number;
        cap: number;
    };
    url: string;
    createdAt?: Date;
    updatedAt?: Date;
}
export interface IPaymentGateway extends PaymentGatewayShape, Document {
    _id: Types.ObjectId;
}

export const PaymentGatewaySchema = new Schema<IPaymentGateway>(
    {
        name: {
            type: String,
            enum: Object.values(PAYMENT_GATEWAY),
            required: true,
        },
        credentials: {
            publicKey: { type: String, required: true },
            secretKey: { type: String, required: true },
            webhookSecret: { type: String },
        },
        isActive: { type: Boolean, default: true },
        defaultForCurrency: {
            type: String,
            enum: Object.values(CURRENCY),
            required: true,
        },
        feeStructure: {
            percentage: { type: Number, required: true },
            fixed: { type: Number, required: true },
            cap: { type: Number, required: true },
        },
        url: { type: String, required: true },
    },
    {
        timestamps: true,
        toJSON: { virtuals: true },
        toObject: { virtuals: true },
    }
);

export const PaymentGateway = mongoose.model<IPaymentGateway>('PaymentGateway', PaymentGatewaySchema);
