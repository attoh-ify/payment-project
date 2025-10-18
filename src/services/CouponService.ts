import { AppError } from '../errors/AppError';
import { paginatedResponse, response } from '../responses';
import { Coupon, ICoupon } from '../models/coupon';
import { Transaction } from '../models/transaction';
import { CURRENCY, DISCOUNT_TYPE, TRANS_STATUS } from '../types/dtos';
import { logger } from '../utils/logger';
import { kafkaProducer } from '../micro-handlers/kafka/producer';


interface coupon {
    id: string;
    organizerId: string;
    collectionId: string | null;
    eventId: string | null;
    code: string;
    discountType: DISCOUNT_TYPE;
    discountValue: number;
    currency: CURRENCY;
    usageLimit: number | null;
    timesUsed: number;
    startDate: Date;
    endDate: Date;
    isActive: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}

function formatCoupon(doc: ICoupon | null | undefined): coupon | null {
    if (!doc) return null;

    return {
        id: doc._id.toString(),
        organizerId: doc.organizerId,
        collectionId: doc.collectionId ?? null,
        eventId: doc.eventId ?? null,
        code: doc.code,
        discountType: doc.discountType,
        discountValue: parseFloat(doc.discountValue?.toString() || '0'),
        currency: doc.currency,
        usageLimit: doc.usageLimit ?? null,
        timesUsed: doc.timesUsed ?? 0,
        startDate: doc.startDate,
        endDate: doc.endDate,
        isActive: doc.isActive ?? true,
        createdAt: doc.createdAt,
        updatedAt: doc.updatedAt,
    };
}


export class CouponService {
    // The Event Service sends a request to the Payment Service via RabbitMQ  (through API Gateway).
    static async createCoupon(
        userId: string,
        code: string,
        discountType: DISCOUNT_TYPE,
        discountValue: number,
        currency: CURRENCY,
        startDate: Date,
        endDate: Date,
        eventId?: string | null,
        collectionId?: string | null,
        usageLimit?: number | null,
        isActive?: boolean): Promise<response> {
        try {
            // Use Rabbitmq to call Event service to validate organizerId against eventId/collectionId
            // confirm the eventId/collectionId is valid
            // if both provided, ensure eventId belongs to collectionId

            let coupon = await Coupon.findOne({ code: code.toUpperCase() })

            const coupondata = {
                organizerId: userId,
                collectionId,
                eventId,
                code: code.toUpperCase(),
                discountType,
                discountValue,
                currency,
                usageLimit,
                timesUsed: 0,
                startDate,
                endDate,
                isActive
            }

            if (coupon) {
                logger.warn(`Attempt to create duplicate coupon with code: ${code}`, { meta: coupondata });
                throw new AppError(`A Coupon already exists with code ${code}`, 400);
            }

            if (new Date(startDate) >= new Date(endDate)) {
                logger.warn('Invalid coupon date range: startDate is not earlier than endDate', { meta: coupondata });
                throw new AppError('Start Date should be earlier than End Date', 400);
            }

            if (discountType === DISCOUNT_TYPE.AMOUNT) {
                if (discountValue <= 0) {
                    logger.warn('Invalid discount value for AMOUNT type coupon', { meta: coupondata });
                    throw new AppError('Discount value should be greater than 0 for discount type - AMOUNT', 400);
                }
            } else if (discountType === DISCOUNT_TYPE.PERCENTAGE) {
                if (discountValue < 0 || discountValue > 100) {
                    logger.warn('Invalid discount value for PERCENTAGE type coupon', { meta: coupondata });
                    throw new AppError('Discount value should be within the range of 0 - 100 for discount type - PERCENTAGE', 400);
                }
            }

            coupon = new Coupon(coupondata);
            await coupon.save();

            // Publish a coupon.created event to Kafka for Analytics Service or other interested parties
            await kafkaProducer.publishAnalyticsEvent(
                "coupon.created",
                {

                }
            );

            return {
                message: 'Coupon was created successfully',
                status: true,
                data: formatCoupon(coupon),
            };
        } catch (err: any) {
            logger.error('Error creating coupon', { meta: err });
            throw new AppError(err.message || 'Error creating coupon', 500);
        }
    };

    static async findAllCouponsPaginated(skip = 0, limit = 10, eventId?: string, collectionId?: string): Promise<paginatedResponse> {
        try {
            const filter: any = {};
            if (eventId) filter.eventId = eventId;
            if (collectionId) filter.collectionId = collectionId;

            const coupons = await Coupon.find(filter)
                .sort({ _id: -1 })
                .skip(skip)
                .limit(limit)
                .lean();
            const formatted = coupons.map(formatCoupon);
            const total = await Coupon.countDocuments(filter);

            return {
                message: 'Organizers coupon list',
                status: true,
                data: {
                    total,
                    limit,
                    skip,
                    items: formatted,
                },
            };
        } catch (err: any) {
            logger.error('Error retrieving coupons', { meta: err });
            throw new AppError(err.message || 'Error retrieving coupons', 500);
        }
    }

    static async couponById(couponId: string): Promise<response> {
        try {
            const coupon = await Coupon.findById(couponId).lean();

            if (!coupon) {
                logger.warn(`Coupon not found with id: ${couponId}`);
                throw new AppError('Coupon not found', 404);
            }

            return {
                message: 'Coupon details',
                status: true,
                data: formatCoupon(coupon),
            };
        } catch (err: any) {
            logger.error('Error retrieving coupon details', { meta: err });
            throw new AppError(err.message || 'Error retrieving coupon details', 500);
        }
    }

    static async deleteCoupon(couponId: string, userId: string): Promise<response> {
        try {
            const coupon = await Coupon.findOne({ _id: couponId, organizerId: userId });

            if (!coupon) {
                logger.warn(`Attempt to delete non-existent or unauthorized coupon. couponId: ${couponId}, userId: ${userId}`);
                throw new AppError("Coupon not found or doesn't belong to this user", 404);
            }

            await Coupon.deleteOne({ _id: couponId });

            // Publish coupon.deleted events.

            return {
                message: 'Event Coupon was deleted',
                status: true,
                data: formatCoupon(coupon),
            };
        } catch (err: any) {
            logger.error('Error deleting coupon', { meta: err });
            throw new AppError(err.message || 'Error deleting coupon', 500);
        }
    };

    static async updateCoupon(userId: string, couponId: string, code?: string, discountValue?: number, usageLimit?: number | null, startDate?: Date, endDate?: Date, isActive?: boolean): Promise<response> {
        try {
            const coupon = await Coupon.findOne({ _id: couponId, organizerId: userId });

            if (!coupon) {
                logger.warn(`Attempt to update non-existent or unauthorized coupon. couponId: ${couponId}, userId: ${userId}`);
                throw new AppError("Coupon not found or doesn't belong to this user", 404);
            }

            if (code && code.toUpperCase() !== coupon.code) {
                const couponCode = code.toUpperCase();
                const exists = await Coupon.findOne({ code: couponCode })
                if (exists) {
                    logger.warn(`Attempt to update coupon to duplicate code: ${couponCode}`);
                    throw new AppError('Another coupon exists with that code', 400);
                };
            };

            const couponStartDate = startDate ? new Date(startDate) : new Date(coupon.startDate)
            const couponEndDate = endDate ? new Date(endDate) : new Date(coupon.endDate)

            if (couponStartDate >= couponEndDate) {
                logger.warn('Invalid coupon date range on update: startDate is not earlier than endDate', {
                    meta: {
                        userId,
                        couponId,
                        code,
                        discountValue,
                        usageLimit,
                        startDate,
                        endDate
                    }
                });
                throw new AppError('Start Date should be earlier than End Date', 400);
            };

            const data: Record<string, any> = {};

            if (code) data.code = code;
            if (discountValue) data.discountValue = discountValue;
            if (usageLimit) data.usageLimit = usageLimit;
            if (startDate) data.startDate = startDate;
            if (endDate) data.endDate = endDate;
            if (isActive) data.isActive = isActive;

            const updatedCoupon = await Coupon.findOneAndUpdate(
                { _id: couponId, organizerId: userId },
                data,
                { new: true }
            );

            // Publish coupon.updated events

            return {
                message: 'Coupon is updated',
                status: true,
                data: formatCoupon(updatedCoupon),
            };
        } catch (err: any) {
            logger.error('Error updating coupon', { meta: err });
            throw new AppError(err.message || 'Error updating coupon', 500);
        }
    };

    // synchronous call (via API Gateway) to the Payment Service.
    static async applyCoupon(
        quantity: number,
        originalPrice: number,
        eventId?: string,
        collectionId?: string,
        couponCode?: string
    ): Promise<response> {
        try {
            const coupon = await Coupon.findOne({ code: couponCode })

            if (!coupon) {
                logger.warn(`Coupon not found with code: ${couponCode}`);
                throw new AppError(`Coupon doesn't exist for coupon code: ${couponCode}`, 404);
            }

            if (!coupon.isActive) {
                logger.warn(`Attempt to apply inactive coupon with code: ${couponCode}`);
                throw new AppError('Coupon is not active for use', 400);
            };

            const now = new Date();

            if (now < coupon.startDate || now > coupon.endDate) {
                logger.warn(`Attempt to apply coupon outside valid date range. code: ${couponCode}`, { meta: { now, startDate: coupon.startDate, endDate: coupon.endDate } });
                throw new AppError('Coupon is currently not valid for use', 400);
            }

            const hasRemainingUses = (
                coupon.usageLimit == null || coupon.timesUsed < coupon.usageLimit
            );

            if (!hasRemainingUses) {
                logger.warn(`Attempt to apply coupon that has reached its max usage limit. code: ${couponCode}`);
                throw new AppError('Coupon has reached its max usage limit', 400);
            }

            if (eventId && coupon.eventId) {
                if (eventId !== coupon.eventId) {
                    logger.warn(`Attempt to apply coupon to non-applicable event. code: ${couponCode}, eventId: ${eventId}`);
                    throw new AppError('Coupon is not applicable to this event', 400);
                }
            } else {
                logger.warn('Conflict in eventId specification')
                throw new AppError('Conflict in eventId specification', 400);
            }

            if (collectionId && coupon.collectionId) {
                if (collectionId !== coupon.collectionId) {
                    logger.warn(`Attempt to apply coupon to non-applicable event. code: ${couponCode}, collectionId: ${collectionId}`);
                    throw new AppError('Coupon is not applicable to this event', 400);
                }
            } else {
                logger.warn('Conflict in collectionId specification')
                throw new AppError('Conflict in collectionId specification', 400);
            }

            const totalAmount = originalPrice * quantity;
            const discountAmount = (coupon.discountType === DISCOUNT_TYPE.PERCENTAGE
                ? totalAmount * (coupon.discountValue / 100)
                : coupon.discountValue)
            const finalPrice = Math.max(totalAmount - discountAmount, 0);

            return {
                message: 'Coupon applied successfully',
                status: true,
                data: {
                    finalPrice,
                    discountAmount,
                    couponId: coupon._id.toString(),
                    numberOfTickets: quantity,
                }
            }
        } catch (error: any) {
            logger.error('Error applying coupon', { meta: error });
            throw new AppError(error.message || 'Error applying coupon', 500);
        }
    }

    static async deactivateCoupon(code: string, userId: string): Promise<response> {
        try {
            const coupon = await Coupon.findOne({ code: code.toUpperCase(), organizerId: userId })

            if (!coupon) {
                logger.warn(`Attempt to deactivate non-existent or unauthorized coupon. code: ${code}, userId: ${userId}`);
                throw new AppError("Coupon not found or doesn't belong to this user", 404);
            }

            if (!coupon.isActive) {
                logger.warn(`Attempt to deactivate an already deactivated coupon. code: ${code}`);
                throw new AppError("Coupon already deactivated", 400);
            }

            const updateCoupon = await Coupon.findOneAndUpdate(
                { code: code.toUpperCase(), organizerId: userId },
                { isActive: false },
                { new: true }
            );

            if (!updateCoupon) {
                logger.warn(`Coupon not found during deactivation. code: ${code}, userId: ${userId}`);
                throw new AppError('Coupon not found', 404);
            }

            return {
                message: 'Coupon deactivated successfully',
                status: true,
                data: formatCoupon(coupon)
            };
        } catch (err: any) {
            logger.error('Error deactivating coupon', { meta: err });
            throw new AppError(err.message || 'Failed to deactivate coupon', 500);
        }
    }

    static async activateCoupon(code: string, userId: string): Promise<response> {
        try {
            const coupon = await Coupon.findOne({ code: code.toUpperCase(), organizerId: userId })

            if (!coupon) {
                logger.warn(`Attempt to activate non-existent or unauthorized coupon. code: ${code}, userId: ${userId}`);
                throw new AppError("Coupon not found or doesn't belong to this user", 404);
            }

            if (coupon.isActive) {
                logger.warn(`Attempt to activate an already active coupon. code: ${code}`);
                throw new AppError("Coupon already activated", 400);
            }

            const updateCoupon = await Coupon.findOneAndUpdate(
                { code: code.toUpperCase(), organizerId: userId },
                { isActive: true },
                { new: true }
            );

            if (!updateCoupon) {
                logger.warn(`Coupon not found during activation. code: ${code}, userId: ${userId}`);
                throw new AppError('Coupon not found', 404);
            }

            return {
                message: 'Coupon activated successfully',
                status: false,
                data: formatCoupon(coupon)
            };
        } catch (err: any) {
            logger.error('Error activating coupon', { meta: err });
            throw new AppError(err.message || 'Failed to activate coupon', 500);
        }
    }

    static async couponsStat() {
        try {
            const stats = await Coupon.aggregate([
                {
                    $match: { isActive: true }
                },
                {
                    $group: {
                        _id: '$type',
                        totalCoupons: { $sum: 1 },
                        totalUses: { $sum: '$usedCount' },
                        averageDiscount: { $avg: '$value' }
                    }
                }
            ]);

            return {
                stats
            };
        } catch (err: any) {
            logger.error('Error fetching coupon statistics', { meta: err });
            throw new AppError(err.message || 'Failed to fetch coupon statistics', 500);
        }
    }

    // payment.coupon.usage.confirmed
    static async couponUsage(couponId: string, transactionId: string, userId: string) {
        try {
            const trans = await Transaction.findOne({ _id: transactionId });

            if (!trans) {
                logger.warn(`Transaction not found with id: ${transactionId}`);
                throw new AppError('Transaction does not exist');
            };

            if (trans.settlementStatus !== TRANS_STATUS.SUCCESS) {
                logger.warn(`Transaction not successful for coupon usage update. transactionId: ${transactionId}, status: ${trans.settlementStatus}`);
                throw new AppError('Transaction has not yet been successfully applied');
            };

            const updateCoupon = await Coupon.findOneAndUpdate(
                { _id: couponId },
                { $inc: { timesUsed: 1 } },
                { new: true }
            );

            if (!updateCoupon) {
                logger.warn(`Coupon not found during usage update. couponId: ${couponId}`);
                throw new AppError('Coupon not found', 404);
            };

            return {
                status: true,
                message: 'Coupon usage updated successfully',
                data: updateCoupon,
            };
        } catch (err: any) {
            logger.error('Error updating coupon usage', { meta: err });
            throw new AppError(err.message || 'Error updating coupon usage', 500);
        }
    }

};
