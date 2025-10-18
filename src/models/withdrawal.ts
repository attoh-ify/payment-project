import mongoose, { Types, Document, Schema } from 'mongoose';
import { USER_ROLE, PAYMENT_GATEWAY, CURRENCY } from '../types/dtos';
import { AppError } from '../errors/AppError';


export interface WithdrawalShape {
  amount: number;
  reason?: string;
  targetBankAccount: {
    accountName: string | null,
    accountNumber: string | null,
    bankName: string | null,
    bankCode: string | null,
    stripeAccountId: string | null
  },
  currency: CURRENCY;
  status: string;
  payment_gateway: PAYMENT_GATEWAY;
  transferCode: string;
  reference: string;
  userId: String;
  userRole: USER_ROLE;
  walletId: string;
  conversionRateUsed?: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IWithdrawal extends WithdrawalShape, Document {
  _id: Types.ObjectId;
}

export const WithdrawalSchema = new Schema<IWithdrawal>(
  {
    amount: { type: Number, required: true },
    reason: { type: String },
    targetBankAccount: {
      accountNumber: { type: String, required: true, trim: true },
      accountName: { type: String, required: true, trim: true },
      bankCode: { type: String, default: '' },
      bankName: { type: String, default: '' },
      stripeAccountId: { type: String, required: false, trim: true },
    },
    currency: {
      type: String,
      enum: Object.values(CURRENCY),
      required: true
    },
    status: { type: String, required: true },
    payment_gateway: {
      type: String,
      enum: Object.values(PAYMENT_GATEWAY),
      required: true,
    },
    transferCode: { type: String, default: '' },
    reference: { type: String, required: true, unique: true, trim: true },
    userId: { type: String, required: true },
    userRole: {
      type: String,
      enum: Object.values(USER_ROLE),
      required: true,
    },
    walletId: {
      type: String,
      ref: 'Wallet',
      required: true,
    },
    conversionRateUsed: { type: Number, required: false },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
  }
);

WithdrawalSchema.pre('validate', function (next) {
  const isNGN = this.currency === CURRENCY.NGN;
  const isUSD = this.currency === CURRENCY.USD;

  if (isNGN) {
    if (!this.targetBankAccount.accountName || !this.targetBankAccount.accountNumber || !this.targetBankAccount.bankName || !this.targetBankAccount.bankCode) {
      return next(new AppError('accountName, accountNumber, bankName, and bankCode is required for NGN transaction.'));
    }
    this.targetBankAccount.stripeAccountId = null;
  } else if (isUSD) {
    if (!this.targetBankAccount.stripeAccountId) {
      return next(new AppError('stripeAccountId is required for USD transaction.'));
    }
    this.targetBankAccount.accountName = null;
    this.targetBankAccount.accountNumber = null;
    this.targetBankAccount.bankName = null;
    this.targetBankAccount.bankCode = null;
  }
  next();
});

WithdrawalSchema.index({ reference: 1, userId: 1 });

export const Withdrawal = mongoose.model<IWithdrawal>('Withdrawal', WithdrawalSchema);
