import mongoose, { Types, Document, Schema } from 'mongoose';
import { CURRENCY, DISCOUNT_TYPE } from '../types/dtos';
import { AppError } from '../errors/AppError';


export interface CouponShape {
  organizerId: string;
  collectionId?: string | null;
  eventId?: string | null;
  code: string;
  discountType: DISCOUNT_TYPE;
  discountValue: number;
  currency: CURRENCY;
  usageLimit?: number | null;
  timesUsed: number;
  startDate: Date;
  endDate: Date;
  isActive?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface ICoupon extends CouponShape, Document {
  _id: Types.ObjectId;
}

const CouponSchema = new Schema<ICoupon>({
  organizerId: { type: String, ref: 'User', required: true },
  collectionId: { type: String, ref: 'Collection', required: false, default: null },
  eventId: { type: String, ref: 'Event', required: false, default: null },
  code: { type: String, required: true, index: true, unique: true, uppercase: true, trim: true },
  discountType: { type: String, required: true, enum: Object.values(DISCOUNT_TYPE) },
  discountValue: { type: Number, required: true, min: 0 },
  currency: {
    type: String,
    enum: Object.values(CURRENCY),
    required: true,
  },
  usageLimit: { type: Number, min: 1, default: null },
  timesUsed: { type: Number, default: 0 },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  isActive: { type: Boolean, default: true },
}, {
  timestamps: true
});

CouponSchema.statics.incrementUsage = async function (couponCode: string, count: number) {
  if (count < 1) {
    throw new AppError('Coupon usage can only be incremented by 1 or more');
  };
  
  const coupon = await this.findOneAndUpdate(
    {
      code: couponCode,
      isActive: true,
      $or: [
        { usageLimit: null },
        { timesUsed: { $lt: '$usageLimit' } },
      ],
      endDate: { $gte: new Date() },
      startDate: { $lte: new Date() }
    },
    { $inc: { timesUsed: count } },
    { new: true }
  );

  if (!coupon) {
    throw new AppError('Coupon usage limit reached or coupon is inactive/expired');
  }

  return coupon;
};

CouponSchema.index({ code: 1 });
CouponSchema.index({ collectionId: 1, eventId: 1 });
CouponSchema.index({ startDate: 1, endDate: 1 });

export const Coupon = mongoose.model<ICoupon>('Coupon', CouponSchema);
