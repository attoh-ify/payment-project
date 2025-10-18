import mongoose, { Types, Document, Schema } from 'mongoose';
import { USER_ROLE, ACTION_TYPE, TYPE } from '../types/dtos';


export interface IncomeAndCostShape {
  amount: number;
  userId: string;
  description: string;
  userRole: USER_ROLE;
  actionType: ACTION_TYPE;
  type: TYPE;
  user: object;
  metadata: object;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IIncomeAndCost extends IncomeAndCostShape, Document {
  _id: Types.ObjectId;
}

export const IncomeAndCostSchema = new Schema<IIncomeAndCost>(
  {
    amount: { type: Number, required: true, default: 0 },
    userId: { type: String, required: true },
    description: { type: String, required: true },
    userRole: { type: String, enum: Object.values(USER_ROLE), required: true },
    actionType: { type: String, enum: Object.values(ACTION_TYPE), required: true },
    type: { type: String, enum: Object.values(TYPE), required: true },
    user: { type: Schema.Types.Mixed, default: {} },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

export const IncomeAndCost = mongoose.model<IIncomeAndCost>('IncomeAndCost', IncomeAndCostSchema);
