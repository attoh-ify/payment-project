import { IPaymentGateway, PaymentGateway } from "../models/paymentGateway";
import { CURRENCY, PAYMENT_GATEWAY } from "../types/dtos";
import { paginatedResponse, response } from "../responses";
import { MAX_LIMIT, MAX_SKIP } from "../constants";
import { AppError } from "../errors/AppError";
import { logger } from "../utils/logger";


interface paymentgateway {
    id: string;
    name: PAYMENT_GATEWAY;
    credentials: {
        publicKey: string;
        secretKey: string;
        webhookSecret?: string;
    };
    isActive: boolean;
    defaultForCurrency?: CURRENCY;
    feeStructure: {
        percentage: number;
        fixed: number;
        cap: number;
    };
    createdAt?: Date;
    updatedAt?: Date;
}

function formatPaymentGateway(doc: IPaymentGateway | null | undefined): paymentgateway | null {
    if (!doc) return null;
    return {
        id: doc._id.toString(),
        name: doc.name,
        credentials: {
            publicKey: doc.credentials.publicKey,
            secretKey: doc.credentials.secretKey,
            webhookSecret: doc.credentials.webhookSecret,
        },
        isActive: doc.isActive,
        defaultForCurrency: doc.defaultForCurrency,
        feeStructure: {
            percentage: doc.feeStructure.percentage,
            fixed: doc.feeStructure.fixed,
            cap: doc.feeStructure.cap,
        },
        createdAt: doc.createdAt,
        updatedAt: doc.updatedAt,
    };
}

export class PaymentGatewayService {
    static async addPaymentGateway(
        name: PAYMENT_GATEWAY,
        credentials: {
            publicKey: string,
            secretKey: string,
            webhookSecret?: string,
        },
        feeStructure: {
            percentage: number,
            fixed: number,
            cap: number,
        },
        url: string,
        defaultForCurrency?: CURRENCY
    ): Promise<response> {
        try {
            const exists = await PaymentGateway.findOne({ name });
            if (exists) {
                logger.warn(`Payment gateway already set for ${name}`);
                throw new AppError(`Payment gateway already set for ${name}`);
            }

            const paymentGateway = await PaymentGateway.create({
                name: PAYMENT_GATEWAY,
                credentials: {
                    publicKey: credentials.publicKey,
                    secretKey: credentials.secretKey,
                    webhookSecret: credentials.webhookSecret,
                },
                feeStructure: {
                    percentage: feeStructure.percentage,
                    fixed: feeStructure.fixed,
                    cap: feeStructure.cap,
                },
                url,
                defaultForCurrency,
                isActive: true
            });

            return {
                message: "Payment gateway added successfully",
                status: true,
                data: formatPaymentGateway(paymentGateway)
            };
        } catch (err: any) {
            logger.error(`Error adding payment gateway: ${err.message}`);
            throw new AppError(`An error occurred while adding a payment gateway. ${err.message}`);
        }
    }

    static async updatePaymentGateway(
        paymentGatewayId: string,
        url: string,
        credentials?: {
            publicKey?: string,
            secretKey?: string,
            webhookSecret?: string,
        },
        defaultForCurrency?: CURRENCY,
        feeStructure?: {
            percentage?: number;
            fixed?: number;
            cap?: number;
        },
    ): Promise<response> {
        const update: Record<string, any> = {};

        if (url) update.url = url;
        if (credentials?.publicKey) update['credentials.publicKey'] = credentials.publicKey;
        if (credentials?.secretKey) update['credentials.secretKey'] = credentials.secretKey;
        if (credentials?.webhookSecret) update['credentials.webhookSecret'] = credentials.webhookSecret;
        if (defaultForCurrency) update.defaultForCurrency = defaultForCurrency;
        if (feeStructure?.percentage !== undefined) update['feeStructure.percentage'] = feeStructure.percentage;
        if (feeStructure?.fixed !== undefined) update['feeStructure.fixed'] = feeStructure.fixed;
        if (feeStructure?.cap !== undefined) update['feeStructure.cap'] = feeStructure.cap;

        try {
            const updatedGateway = await PaymentGateway.findByIdAndUpdate(
                paymentGatewayId,
                { $set: update },
                { new: true }
            );

            if (!updatedGateway) {
                logger.warn(`Payment gateway not found for ID: ${paymentGatewayId}`);
                throw new AppError(`Payment gateway not found for ID: ${paymentGatewayId}`);
            }

            return {
                message: 'Payment gateway updated successfully',
                status: true,
                data: formatPaymentGateway(updatedGateway)
            };
        } catch (err: any) {
            logger.error(`Error updating payment gateway: ${err.message}`);
            throw new AppError(`An error occurred while updating a payment gateway. ${err.message}`);
        }
    }

    static async removePaymentGateway(paymentGatewayId: string): Promise<response> {
        try {
            const removedGateway = await PaymentGateway.findByIdAndUpdate(
                { _id: paymentGatewayId },
                { $set: { isActive: false } },
                { new: true }
            );

            if (!removedGateway) {
                logger.warn(`Payment gateway not found for ID: ${paymentGatewayId}`);
                throw new AppError(`Payment gateway not found for ID: ${paymentGatewayId}`);
            }

            return {
                message: 'Payment gateway removed successfully (soft delete)',
                status: true,
                data: formatPaymentGateway(removedGateway)
            };
        } catch (err: any) {
            logger.error(`Error removing payment gateway: ${err.message}`);
            throw new AppError(`An error occurred while removing a payment gateway. ${err.message}`);
        }
    }

    static async findAllPaymentGatewaysPaginated(skip = 0, limit = 10, query = {}): Promise<paginatedResponse> {
        try {
            const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), MAX_LIMIT);
            const safeSkip = Math.min(Math.max(Number(skip) || 0, 0), MAX_SKIP);

            const paymentGateways = await PaymentGateway.find(query)
                .sort({ _id: -1 })
                .skip(safeSkip)
                .limit(safeLimit)
                .lean();
            const formatted = paymentGateways.map(formatPaymentGateway);
            const total = await PaymentGateway.countDocuments(query);

            return {
                message: 'Payment gateway list',
                status: true,
                data: {
                    total,
                    limit,
                    skip,
                    items: formatted,
                },
            };
        } catch (err: any) {
            logger.error(`Error fetching payment gateways: ${err.message}`);
            throw new AppError(`An error occurred while fetching payment gateways. ${err.message}`);
        }
    }
}
