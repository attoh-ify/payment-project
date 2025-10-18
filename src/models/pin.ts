import mongoose, { Types, Document, Schema } from 'mongoose';
import bcrypt from 'bcrypt';
import { USER_ROLE } from '../types/dtos';
import { PIN_RETRIES } from '../constants';


export interface PinShape {
triesLeft: number;
  pin: string;
  userId: string;
  userRole: USER_ROLE;
  walletId: string;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IPin extends PinShape, Document {
  _id: Types.ObjectId;
  comparePin(candidatePin: string): Promise<boolean>;
}

const SALT_ROUNDS = 10;

export const PinSchema = new Schema<IPin>(
  {
    triesLeft: { type: Number, required: true, default: PIN_RETRIES },
    pin: { type: String, required: true },
    userId: { type: String, required: true },
    userRole: { type: String, enum: Object.values(USER_ROLE), required: true },
    walletId: { type: String, required: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

PinSchema.pre('save', async function (next) {
  if (this.isModified('pin')) {
    const salt = await bcrypt.genSalt(SALT_ROUNDS);
    this.pin = await bcrypt.hash(this.pin, salt);
  }
  next();
});

PinSchema.methods.comparePin = async function (candidatePin: string) {
  return bcrypt.compare(candidatePin, this.pin);
};

PinSchema.index({ userId: 1, walletId: 1 });

export const Pin = mongoose.model<IPin>('Pin', PinSchema);
