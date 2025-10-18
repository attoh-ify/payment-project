import mongoose, { Types, Document, Schema } from 'mongoose';
import { USER_ROLE, TRANS_STATUS, PAYMENT_GATEWAY, CURRENCY, TRANS_TYPE, PAYMENT_METHOD } from '../types/dtos';

export interface TransactionShape {
  // amount
  amount: number;
  currency: CURRENCY;
  gateway_fee?: number;
  settlementAmount?: number;
  settlementCurrency: CURRENCY;

  // sender information
  senderName?: string;
  senderId?: string;
  senderEmail?: string;
  senderRole?: USER_ROLE;
  senderWalletId?: string;
  senderBalance?: number;
  // device information
  senderDevice: {
    Type?: string;
    deviceId?: string;
    ipAddress?: string;
    location?: string;
  };

  // recipient information
  recipientName: string;
  recipientId: string;
  recipientEmail: string;
  recipientRole: USER_ROLE;
  recipientWalletId?: string;
  recipientBalance?: number;

  // transaction information
  settlementDate?: Date;
  settlementStatus: TRANS_STATUS;
  description: string;
  reference?: string;
  payment_gateway: PAYMENT_GATEWAY;
  payment_method?: PAYMENT_METHOD;
  transactionType?: TRANS_TYPE;
  failureReason?: string;
  conversionRateUsed?: number;

  // security information
  isSuspicious?: boolean;

  // metadata
  metadata: {
    checkouturl?: string;
    ticketPaymentId?: string;
    couponUsage?: {
      quantity: number,
      code: string,
    };
    [key: string]: any;
  };
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ITransaction extends TransactionShape, Document {
  _id: Types.ObjectId;
}

export const TransactionSchema = new Schema<ITransaction>(
  {
    // amounts
    amount: { type: Number, required: true },
    currency: { type: String, enum: Object.values(CURRENCY), required: true },
    gateway_fee: { type: Number },
    settlementAmount: { type: Number },
    settlementCurrency: { type: String, enum: Object.values(CURRENCY), required: true },

    // sender information
    senderName: { type: String },
    senderId: { type: String },
    senderEmail: { type: String },
    senderRole: { type: String, enum: Object.values(USER_ROLE) },
    senderWalletId: { type: String, ref: 'Wallet' },
    senderBalance: { type: Number },
    // device information
    senderDevice: {
      Type: { type: String },
      deviceId: { type: String },
      ipAddress: { type: String },
      location: { type: String },
    },

    // recipient information
    recipientName: { type: String, required: true },
    recipientId: { type: String, required: true },
    recipientEmail: { type: String, required: true },
    recipientRole: { type: String, enum: Object.values(USER_ROLE), required: true },
    recipientWalletId: { type: String, ref: 'Wallet' },
    recipientBalance: { type: Number },

    // transaction information
    settlementDate: { type: Date },
    settlementStatus: { type: String, enum: Object.values(TRANS_STATUS), required: true, default: TRANS_STATUS.PENDING },
    description: { type: String, required: true },
    reference: { type: String, unique: true },
    payment_gateway: { type: String, enum: Object.values(PAYMENT_GATEWAY), required: true },
    payment_method: { type: String, enum: Object.values(PAYMENT_METHOD) },
    transactionType: { type: String, enum: Object.values(TRANS_TYPE), required: true },
    failureReason: { type: String },
    conversionRateUsed: { type: Number, default: 1 },

    // security
    isSuspicious: { type: Boolean, default: false },

    // metadata
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

TransactionSchema.index({ reference: 1 });

export const Transaction = mongoose.model<ITransaction>('Transaction', TransactionSchema);