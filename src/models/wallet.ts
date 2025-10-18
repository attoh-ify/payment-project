import mongoose, { Types, Document, Schema } from 'mongoose';
import { WALLET_STATUS, USER_ROLE } from '../types/dtos';


export interface WalletShape {
  userId: string;
  userRole: USER_ROLE;
  balance: {
    NGN: number,
    USD: number,
    ETH: number
  };
  status: WALLET_STATUS;
  bankName?: string;
  accountName?: string;
  accountNumber?: string;
  balanceUpdatedAt?: Date;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IWallet extends WalletShape, Document {
  _id: Types.ObjectId;
}

export const WalletSchema = new Schema<IWallet>(
  {
    userId: { type: String, required: true },
    userRole: {
      type: String,
      enum: Object.values(USER_ROLE),
      required: true,
    },
    balance: {
      NGN: { type: Number, default: 0 },
      USD: { type: Number, default: 0 },
      ETH: { type: Number, default: 0 },
    },
    status: {
      type: String,
      enum: Object.values(WALLET_STATUS),
      required: true
    },
    bankName: { type: String },
    accountName: { type: String },
    accountNumber: { type: String },
    balanceUpdatedAt: { type: Date, default: Date.now },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

WalletSchema.index({ userId: 1, userRole: 1, currency: 1 }, { unique: true });

export const Wallet = mongoose.model<IWallet>('Wallet', WalletSchema);
