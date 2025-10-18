import mongoose, { Types, Document, Schema } from 'mongoose';
import { CURRENCY, PAYMENT_METHOD, PAYMENT_GATEWAY, TICKET_STATUS } from '../types/dtos';


export interface TicketPaymentShape {
    eventId: string;
    ticketTypeId: string;
    registrationId: string;
    purchaserId: string;
    organizerId: string;
    totalAmount: number;
    currency: CURRENCY;
    paymentMethod: PAYMENT_METHOD;
    paymentGateway: PAYMENT_GATEWAY;
    paymentGatewayTransactionId?: string;
    status: TICKET_STATUS;
    transactionIds: string[];
    isGroupPurchase: boolean;
    groupMembersCount?: number;
    groupMemberEmails?: string[];
    paidAt?: Date;
    metaData?: Record<string, any>;
    createdAt?: Date;
    updatedAt?: Date;
}

export interface ITicketPayment extends TicketPaymentShape, Document {
    _id: Types.ObjectId;
}

export const TicketPaymentSchema = new Schema<ITicketPayment>(
    {
        eventId: { type: String, required: true },  // , ref: 'Event'
        ticketTypeId: { type: String, required: true },  // , ref: 'TicketType'
        registrationId: { type: String, required: true },  // , ref: 'EventRegistration'
        purchaserId: { type: String, required: true },
        organizerId: { type: String, required: true },
        totalAmount: { type: Number, required: true },
        currency: {
            type: String,
            enum: Object.values(CURRENCY),
            required: true,
        },
        paymentMethod: {
            type: String,
            enum: Object.values(PAYMENT_METHOD),
            required: true,
        },
        paymentGateway: {
            type: String,
            enum: Object.values(PAYMENT_GATEWAY),
            required: true
        },
        paymentGatewayTransactionId: { type: String, required: false, default: "" },
        status: {
            type: String,
            enum: Object.values(TICKET_STATUS),
            required: true
        },
        transactionIds: { type: [String], required: true },
        isGroupPurchase: { type: Boolean, default: false },
        groupMembersCount: { type: Number },
        groupMemberEmails: { type: [String] },
        paidAt: { type: Date, default: Date.now },
        metaData: { type: Schema.Types.Mixed, default: {} }
    },
    {
        timestamps: true,
        toJSON: { virtuals: true },
        toObject: { virtuals: true },
    }
);

TicketPaymentSchema.index({ eventId: 1, purchaserId: 1, organizerId: 1, status: 1 });

export const TicketPayment = mongoose.model<ITicketPayment>('TicketPayment', TicketPaymentSchema);
