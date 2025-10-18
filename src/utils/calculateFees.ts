import { TICKET_PAYMENT_PLATFORM_SHARE } from "../constants";
import { AppError } from "../errors/AppError";
import { PaymentGateway } from "../models/paymentGateway";
import { PAYMENT_GATEWAY } from "../types/dtos";
import { logger } from "./logger";

export const calculatePlatformFee = (amount: number): number => {
    return TICKET_PAYMENT_PLATFORM_SHARE * amount;
};

export const calculateGatewayFee = async (amount: number, gateway_name: PAYMENT_GATEWAY): Promise<number> => {
    const gateway = await PaymentGateway.findOne({
        name: gateway_name.toUpperCase(),
        isActive: true,
    }).lean();

    if (!gateway) {
        logger.error(`No active payment gateway configured for ${gateway_name.toUpperCase()}`);
        throw new AppError(`No active payment gateway configured for ${gateway_name.toUpperCase()}`, 400)
    }

    const s1 = amount + gateway.feeStructure.fixed;
    const s2 = 100 * s1;
    const s3 = 100 - gateway.feeStructure.percentage;
    const s4 = s2/s3;
    const rawGatewayFee = Math.ceil(s4 - amount);
    let gatewayFee = rawGatewayFee;
    if (gateway.feeStructure.cap > 0) {
        gatewayFee = Math.min(rawGatewayFee, gateway.feeStructure.cap);
    };
    return gatewayFee;
};
