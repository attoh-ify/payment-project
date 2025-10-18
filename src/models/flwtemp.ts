import mongoose, { Types, Document, Schema } from 'mongoose';


export interface FlwTempShape {
  reference: string;
  transactionId: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IFlwTemp extends FlwTempShape, Document {
  _id: Types.ObjectId;
}

export const FlwTempSchema = new Schema<IFlwTemp>(
  {
    reference: { type: String, required: true },
    transactionId: { type: String, required: true },
  },
  { timestamps: true }
);

export const FlwTemp = mongoose.model<IFlwTemp>('FlwTemp', FlwTempSchema);
