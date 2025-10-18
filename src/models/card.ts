import mongoose, { Types, Document, Schema } from 'mongoose';
import { PAYMENT_GATEWAY, USER_ROLE } from '../types/dtos';


export interface CardShape {
  name: string;
  bank: string;
  email: string;
  token: string;
  country: string;
  cardType: string;  // make this an enum
  lastFour: string;
  authModel: object;
  signature: string;
  reference: string;
  userId: string;
  userRole: USER_ROLE;
  isDefault: boolean;
  isActive: boolean;
  platform: PAYMENT_GATEWAY;
  expiryYear: string;
  expiryMonth: string;
  deletedAt?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ICard extends CardShape, Document {
  _id: Types.ObjectId;
}

export const CardSchema = new Schema<ICard>(
  {
    name: { type: String, required: true },
    bank: { type: String, required: true },
    email: { type: String, required: true },
    token: { type: String, required: true },
    country: { type: String, required: true },
    cardType: { type: String, required: true },
    lastFour: { type: String, required: true },
    authModel: { type: Schema.Types.Mixed, required: true },
    signature: { type: String, required: true },
    reference: { type: String, required: true, unique: true },
    userId: { type: String, required: true },
    userRole: { type: String, enum: Object.values(USER_ROLE), required: true },
    isDefault: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },
    platform: { type: String, enum: Object.values(PAYMENT_GATEWAY), required: true },
    expiryYear: { type: String, required: true },
    expiryMonth: { type: String, required: true },
    deletedAt: { type: Date, required: false, default: null },
  },
  { timestamps: true }
);

CardSchema.index({ _id: 1, userId: 1 });

export const Card = mongoose.model<ICard>('Card', CardSchema);
