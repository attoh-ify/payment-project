import mongoose, { Types, Document, Schema } from 'mongoose';
import { USER_ROLE } from '../types/dtos';


export interface BeneficiaryShape {
  accountNumber: string;
  accountName: string;
  bankCode: string;
  bankName: string;
  userId: string;
  userRole: USER_ROLE;
  userEmail: string;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IBeneficiary extends BeneficiaryShape, Document {
  _id: Types.ObjectId;
}

const BeneficiarySchema = new Schema<IBeneficiary>(
  {
    accountNumber: { type: String, required: true },
    accountName: { type: String, required: true },
    bankCode: { type: String, required: true },
    bankName: { type: String, required: true },
    userId: { type: String, required: true },
    userRole: { type: String, enum: Object.values(USER_ROLE), required: true },
    userEmail: { type: String, required: true },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
  }
);

BeneficiarySchema.index(
  { userId: 1, accountNumber: 1, bankCode: 1 },
  { unique: true }
);

export const Beneficiary = mongoose.model<IBeneficiary>('Beneficiary', BeneficiarySchema);
