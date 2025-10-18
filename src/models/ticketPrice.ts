import mongoose, { Types, Document, Schema } from 'mongoose';
import { CURRENCY } from '../types/dtos';


export interface TicketPriceShape {
    ticketId: string;
    price: number;
    baseCurrency: CURRENCY;
    createdAt?: Date;
    updatedAt?: Date;
}
export interface ITicketPrice extends TicketPriceShape, Document {
    _id: Types.ObjectId;
}

export const TicketPriceSchema = new Schema<ITicketPrice>(
    {
        ticketId: { type: String, required: true },
        price: { type: Number, required: true },
        baseCurrency: { type: String, enum: Object.values(CURRENCY), required: true },
    },
    { timestamps: true }
);

export const TicketPrice = mongoose.model<ITicketPrice>('TicketPrice', TicketPriceSchema);
