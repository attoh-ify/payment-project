import { AppError } from "../errors/AppError";
import { CURRENCY, PAYMENT_GATEWAY, PAYMENT_METHOD, TICKET_STATUS, USER_ROLE, TRANS_TYPE, TRANS_STATUS } from "../types/dtos";
import { createReference } from "../utils/reference";
import { CreditUserWallet, DebitUserWallet, TransactionDto } from "../dtos/transaction.dto";
import { User } from "../models/user";
import { PaymentGateway } from "../models/paymentGateway";
import { TicketPayment } from "../models/ticketPayment";
import { TicketPrice } from "../models/ticketPrice";
import { Wallet } from "../models/wallet";
import { CouponService } from "./CouponService";
import { WalletService } from "./WalletService";
import { Payment } from "./Payment";
import { FlwTemp } from "../models/flwtemp";
import { publishEvent } from "../utils/publishEvent";
import { calculateGatewayFee, calculatePlatformFee } from "../utils/calculateFees";
import { validatePaymentGatewayChoice, validatePaymentRequest } from "../utils/validators";
import { config } from "../config";
import { logger } from "../utils/logger";
import { Transaction } from "../models/transaction";
import { TransactionRepository } from "../repository/transaction.repository";


interface createTicketPaymentDto {
    eventId: string;
    ticketTypeId: string;
    registrationId: string;
    purchaserId: string;
    organizerId: string;
    totalAmount: number;
    currency: CURRENCY;
    paymentMethod: PAYMENT_METHOD;
    paymentGateway: PAYMENT_GATEWAY;
    paymentGatewayTransactionId?: string;
    status: TICKET_STATUS;
    transactionIds: string[];
    isGroupPurchase: boolean;
    groupMembersCount?: number;
    groupMemberEmails?: string[];
    metaData?: Record<string, any>;
}

export interface HandleTicketPurchase {
    ticketPaymentId: string;
    transactionId: string;
    reference: string;
    recipientId: string;
    recipientRole: USER_ROLE;
    recipientName: string;
    recipientEmail: string;
    settlementAmount: number;
    amountPaid: number;
    settlementCurrency: CURRENCY;
}

export class TicketPaymentService {
    // payment.ticket.purchase.request
    static async initiateTicketPayment(
        userName: string,
        guestId: string,
        geustEmail: string,
        eventId: string,
        organizerId: string,
        ticketDetails: {
            ticketTypeId: string,
            quantity: number,
            unitPrice: number,
            couponCode?: string,
        },
        paymentMethodDetails: {
            payment_gateway: PAYMENT_GATEWAY,
            cardToken: string,
            currency: CURRENCY,
        },
        isGroupPurchase: boolean,
        successCallbackUrl: string,
        failureCallbackUrl: string,
        returnWalletPaymentLink: boolean,
        groupMembersEmails?: string[],
        registrationIds?: string[],
    ) {
        validatePaymentGatewayChoice(paymentMethodDetails.payment_gateway, paymentMethodDetails.currency)

        // const organizer = await User.findOne({ _id: dto.organizerId })  // Ensure organizerId is valid
        // const guest = await User.findOne({ _id: dto.guestId })  // Ensure guestId is valid
        // if (!organizer || !guest) {
        //     logger.error(`Organizer or Guest not found. OrganizerId: ${dto.organizerId}, GuestId: ${dto.guestId}`);
        //     throw new AppError("Organizer or Guest not found");
        // }
        const guestName = "guest name";  // placeholder until we have guest object
        const organizerName = "organizer name";
        const organizerEmail = "organizer email";

        if (isGroupPurchase) {
            if (!groupMembersEmails || groupMembersEmails.length === 0) {
                logger.error("Group purchase requires group member emails");
                throw new AppError("Group purchase requires group member emails", 400);
            }
            if (ticketDetails.quantity !== groupMembersEmails.length) {
                logger.error("For group purchase, quantity must match number of group member emails provided");
                throw new AppError("For group purchase, quantity must match number of group member emails provided", 400);
            }
        }

        const ticketPricing = await TicketPrice.findOne({ ticketId: ticketDetails.ticketTypeId });
        if (!ticketPricing) {
            logger.error(`Pricing not set for ticketId: ${ticketDetails.ticketTypeId}`);
            throw new AppError("Pricing not set for this ticket");
        };

        const ticketUnitPrice = ticketPricing.price;
        const ticketCurrency = ticketPricing.baseCurrency;

        const discountAmount = ticketDetails.couponCode ?
            (await CouponService.applyCoupon(
                ticketDetails.quantity,  // quantity
                Number(ticketUnitPrice),  // originalPrice
                eventId,  // eventId
                ticketDetails.couponCode,  // couponCode
            )).data.finalPrice : 0;

        let totalTicketPrice = (Number(ticketUnitPrice) * ticketDetails.quantity) - discountAmount;

        if (ticketCurrency !== paymentMethodDetails.currency) {
            // TODO: handle cross currency payment in another function
            return;
        }

        if (returnWalletPaymentLink) {
            const wallet = await Wallet.findOne({ userId: guestId, isActive: true }).select('balance').lean();
            if (!wallet) {
                logger.error(`Wallet not found or inactive for user: ${guestId}`);
                throw new AppError("Wallet not found for User or is not active", 404);
            };

            const balance = wallet.balance[paymentMethodDetails.currency];

            if (Number(balance) < totalTicketPrice) {
                return;
            }

            return await this.handleTicketPaymentFromWallet(
                userName,
                guestId,
                geustEmail,
                eventId,
                organizerId,
                organizerName,
                organizerEmail,
                {
                    ticketTypeId: ticketDetails.ticketTypeId,
                    quantity: ticketDetails.quantity,
                    unitPrice: ticketDetails.unitPrice,
                    couponCode: ticketDetails.couponCode,
                },
                {
                    payment_gateway: paymentMethodDetails.payment_gateway,
                    cardToken: paymentMethodDetails.cardToken,
                    currency: paymentMethodDetails.currency,
                },
                isGroupPurchase,
                successCallbackUrl,
                failureCallbackUrl,
                returnWalletPaymentLink,
                totalTicketPrice,
                guestName,
                groupMembersEmails,
                registrationIds,
            );
        }

        const gateway = await PaymentGateway.findOne({
            name: paymentMethodDetails.payment_gateway,
            isActive: true,
        }).lean();

        if (!gateway) {
            logger.error(`No active payment gateway configured for ${paymentMethodDetails.payment_gateway}`);
            throw new AppError(`No active payment gateway configured for ${paymentMethodDetails.payment_gateway}`, 400)
        }

        const gatewayFee = await calculateGatewayFee(totalTicketPrice, paymentMethodDetails.payment_gateway);
        const totalAmount = totalTicketPrice + gatewayFee;

        const transactionType = TRANS_TYPE.TICKET_PURCHASE;
        const senderId = guestId;
        const senderRole = USER_ROLE.GUEST;

        await validatePaymentRequest(senderId, senderRole, totalAmount, paymentMethodDetails.currency, transactionType);

        const input2: createTicketPaymentDto = {
            eventId: eventId,
            ticketTypeId: ticketDetails.ticketTypeId,
            registrationId: registrationIds?.[0] || "",
            purchaserId: guestId,
            organizerId: organizerId,
            totalAmount,
            currency: paymentMethodDetails.currency,
            paymentMethod: PAYMENT_METHOD.CARD,
            paymentGateway: gateway.name,
            status: TICKET_STATUS.PENDING,
            transactionIds: [],
            isGroupPurchase: isGroupPurchase,
            groupMembersCount: groupMembersEmails?.length || 0,
            groupMemberEmails: groupMembersEmails || [],
            metaData: {
                ticketDetails: ticketDetails,
                successCallbackUrl: successCallbackUrl,
                failureCallbackUrl: failureCallbackUrl
            }
        };
        const ticketPayment = await TicketPayment.create(input2)
        await ticketPayment.save();

        const input: TransactionDto = {
            // amount
            amount: totalAmount,
            currency: paymentMethodDetails.currency,
            settlementCurrency: ticketCurrency,

            // device information
            senderDevice: {},
            // recipient information
            recipientName: organizerName,
            recipientId: organizerId,
            recipientEmail: organizerEmail,
            recipientRole: USER_ROLE.ORGANIZER,

            // transaction information
            settlementStatus: TRANS_STATUS.PENDING,
            description: "",
            payment_gateway: paymentMethodDetails.payment_gateway,
            transactionType: TRANS_TYPE.TICKET_PURCHASE,

            // security information
            isSuspicious: false,

            // metadata
            metadata: {
                ticketPaymentId: ticketPayment.id,
                ...(ticketDetails.couponCode && {
                    couponUsage: {
                        quantity: ticketDetails.quantity,
                        code: ticketDetails.couponCode,
                    }
                }),
            },
        }
        const transaction = await TransactionRepository.create(input);

        const Payments = new Payment();
        const res = await Payments.generateCheckoutURL(paymentMethodDetails.payment_gateway, {
            amount: totalAmount,
            email: geustEmail,
            name: userName,
            userRole: USER_ROLE.GUEST,
            currency: paymentMethodDetails.currency,
            transactionId: transaction.id
        });

        if (!res.status) {
            try {
                await transaction.deleteOne();
                await ticketPayment.deleteOne();
            } catch (err: any) {
                logger.error("Error during cleanup after failed payment initiation");
                throw new AppError("Critical: Failed to cleanup after payment initiation failure. Manual intervention may be required.");
            }

            logger.error(`Failed to create checkout URL: ${res.message || 'Unknown error'}`);
            throw new AppError(
                res.message || `Failed to create checkout URL for ${paymentMethodDetails.payment_gateway}`
            );
        }

        if (paymentMethodDetails.payment_gateway === PAYMENT_GATEWAY.FLUTTERWAVE) {
            await FlwTemp.create({
                reference: res.ref,
                transactionId: transaction.id
            });
        }

        transaction.metadata.checkouturl = res.url;
        await transaction.save();

        return {
            status: "SUCCESS",
            checkoutUrl: res.url,
            internalTicketPaymentId: ticketPayment._id.toString(),
        }
    }

    private static async handleTicketPaymentFromWallet(
        userName: string,
        guestId: string,
        geustEmail: string,
        eventId: string,
        organizerId: string,
        organizerName: string,
        organizerEmail: string,
        ticketDetails: {
            ticketTypeId: string,
            quantity: number,
            unitPrice: number,
            couponCode?: string,
        },
        paymentMethodDetails: {
            payment_gateway: PAYMENT_GATEWAY,
            cardToken: string,
            currency: CURRENCY,
        },
        isGroupPurchase: boolean,
        successCallbackUrl: string,
        failureCallbackUrl: string,
        returnWalletPaymentLink: boolean,
        totalTicketPrice: number,
        guestName: string,
        groupMembersEmails?: string[],
        registrationIds?: string[],
    ) {


        const transactionType = TRANS_TYPE.TICKET_PURCHASE;
        const currency = paymentMethodDetails.currency;
        const totalAmount = totalTicketPrice;
        await validatePaymentRequest(guestId, USER_ROLE.GUEST, totalAmount, currency, transactionType);

        const input: createTicketPaymentDto = {
            eventId: eventId,
            ticketTypeId: ticketDetails.ticketTypeId,
            registrationId: registrationIds?.[0] || "",
            purchaserId: guestId,
            organizerId: organizerId,
            totalAmount,
            currency,
            paymentMethod: PAYMENT_METHOD.WALLET,
            paymentGateway: PAYMENT_GATEWAY.WALLET,
            status: TICKET_STATUS.PENDING,
            transactionIds: [''],
            isGroupPurchase: isGroupPurchase,
            groupMembersCount: groupMembersEmails?.length || 1,
            groupMemberEmails: groupMembersEmails || [],
            metaData: {
                ticketDetails: ticketDetails,
            }
        }
        const ticketPayment = await TicketPayment.create(input);

        const input1: TransactionDto = {
            // amount
            amount: totalAmount,
            currency,
            gateway_fee: 0,
            settlementCurrency: currency,

            // sender information
            senderName: guestName,
            senderId: guestId,
            senderEmail: geustEmail,
            senderRole: USER_ROLE.GUEST,
            // device information
            senderDevice: {},

            // recipient information
            recipientName: organizerName,
            recipientId: organizerId,
            recipientEmail: organizerEmail,
            recipientRole: USER_ROLE.ORGANIZER,

            // transaction information
            settlementStatus: TRANS_STATUS.PENDING,
            description: "",
            payment_gateway: PAYMENT_GATEWAY.WALLET,
            payment_method: PAYMENT_METHOD.WALLET,
            transactionType: TRANS_TYPE.TICKET_PURCHASE,

            // security information
            isSuspicious: false,

            // metadata
            metadata: {},
        };
        const transaction1 = await TransactionRepository.create(input1);  // guest and organizer

        const input2: TransactionDto = {
            // amount
            amount: totalAmount,
            currency,
            gateway_fee: 0,
            settlementCurrency: currency,

            // sender information
            senderName: organizerName,
            senderId: organizerId,
            senderEmail: organizerEmail,
            senderRole: USER_ROLE.ORGANIZER,
            // device information
            senderDevice: {},

            // recipient information
            recipientName: config.payme.platform_name,
            recipientId: config.payme.user_id,
            recipientEmail: config.payme.platform_email,
            recipientRole: USER_ROLE.PLATFORM,

            // transaction information
            settlementStatus: TRANS_STATUS.PENDING,
            description: "",
            payment_gateway: PAYMENT_GATEWAY.WALLET,
            payment_method: PAYMENT_METHOD.WALLET,
            transactionType: TRANS_TYPE.PLATFORM_FEE,

            // security information
            isSuspicious: false,

            // metadata
            metadata: {},
        };
        const transaction2 = await TransactionRepository.create(input2);  // organizer and platform

        const platformFee = calculatePlatformFee(totalTicketPrice);
        const transaction1Id = transaction1.id;
        const transaction2Id = transaction2.id;

        const debitGuestPayload: DebitUserWallet = {
            transactionId: transaction1Id,
            senderId: guestId,
            senderRole: USER_ROLE.GUEST,
        };

        const creditOrganizerPayload: CreditUserWallet = {
            transactionId: transaction1Id,
            recipientId: organizerId,
            recipientRole: USER_ROLE.ORGANIZER,
            settlementAmount: totalAmount,
        };

        const debitOrganizerPayload: DebitUserWallet = {
            transactionId: transaction2Id,
            senderId: organizerId,
            senderRole: USER_ROLE.ORGANIZER,
        };

        const creditPlatformPayload: CreditUserWallet = {
            transactionId: transaction2Id,
            recipientId: config.payme.user_id,
            recipientRole: USER_ROLE.PLATFORM,
            settlementAmount: platformFee,
        };

        await ticketPayment.save();

        WalletService.debitUserWallet(debitGuestPayload);  // Debit Guest
        WalletService.creditUserWallet(creditOrganizerPayload);  // Credit Organizer
        WalletService.debitUserWallet(debitOrganizerPayload);  // Debit Organizer (platform fee)
        WalletService.creditUserWallet(creditPlatformPayload);  // Credit Platform (commision)
        ticketPayment.status = TICKET_STATUS.COMPLETED;
        ticketPayment.save();

        // TODO: publish payment.ticket.purchase.completed (RabbitMQ) to Event Service.

        return {
            status: "SUCCESS"
        }
    }

    static async storeTicketPrice(ticketId: string, price: number, baseCurrency: CURRENCY) {
        // TODO: call event service to confirm ticket exists

        const exists = await TicketPrice.findOne({ ticketId });
        if (exists) {
            logger.error(`Ticket price already stored for ticket: ${ticketId}`);
            throw new AppError(`Ticket price has already been stored for ticket: ${ticketId}`);
        }

        const input = {
            ticketId,
            price,
            baseCurrency
        };

        const ticketPrice = await TicketPrice.create({ ...input });
        await ticketPrice.save();

        return {
            ticketPrice
        }
    };

    static async handleTicketPurchase(data: HandleTicketPurchase) {
        const ticketPayment = await TicketPayment.findById(data.ticketPaymentId);
        if (!ticketPayment) {
            logger.error(`Ticket payment not found: ${data.ticketPaymentId}`);
            throw new AppError('Ticket payment not found', 404);
        }

        const platformFee = calculatePlatformFee(data.settlementAmount);

        const creditOrganizerData: CreditUserWallet = {
            transactionId: data.transactionId,
            recipientId: data.recipientId,
            recipientRole: data.recipientRole,
            settlementAmount: data.settlementAmount,
        };

        const input: TransactionDto = {
            // amount
            amount: platformFee,
            currency: data.settlementCurrency,
            gateway_fee: 0,
            settlementCurrency: data.settlementCurrency,

            // sender information
            senderName: data.recipientName,
            senderId: data.recipientId,
            senderEmail: data.recipientEmail,
            senderRole: USER_ROLE.ORGANIZER,
            // device information
            senderDevice: {},

            // recipient information
            recipientName: config.payme.platform_name,
            recipientId: config.payme.user_id,
            recipientEmail: config.payme.platform_email,
            recipientRole: USER_ROLE.PLATFORM,

            // transaction information
            settlementStatus: TRANS_STATUS.PENDING,
            description: `Platform fee for ticket purchased`,
            payment_gateway: PAYMENT_GATEWAY.WALLET,
            payment_method: PAYMENT_METHOD.WALLET,
            transactionType: TRANS_TYPE.PLATFORM_FEE,

            // security information
            isSuspicious: false,

            // metadata
            metadata: {},
        };
        const transaction = await TransactionRepository.create(input);  // organizer and platform

        const debitOrganizerFeeData: DebitUserWallet = {
            transactionId: transaction.id,
            senderId: data.recipientId,
            senderRole: data.recipientRole,
        };

        const creditPlatformData: CreditUserWallet = {
            transactionId: transaction.id,
            recipientId: config.payme.user_id,
            recipientRole: USER_ROLE.PLATFORM,
            settlementAmount: platformFee,
        };

        // credit organizer
        await WalletService.creditUserWallet(creditOrganizerData);
        // debit organizer (platform fees)
        await WalletService.debitUserWallet(debitOrganizerFeeData);
        // credit platform (commission)
        await WalletService.creditUserWallet(creditPlatformData);
        // create income and cost for platform

        ticketPayment.status = TICKET_STATUS.COMPLETED;
        ticketPayment.paidAt = new Date();
        await ticketPayment.save();

        await publishEvent('payment.ticket.purchase.completed', {
            ticketPaymentId: ticketPayment._id,
            guestId: ticketPayment.purchaserId,
            totalAmount: ticketPayment.totalAmount,
            paymentGatewayTransactionId: data.reference,
            isGroupPurchase: ticketPayment.isGroupPurchase,
            groupMembersEmails: ticketPayment.groupMemberEmails
        },
            ''
        );
        // Notification Service: Publish notification.send.email.request (RabbitMQ) for guest (payment receipt) and organizer (new payment received).

        //     await Kafka.publish('audit.log.payment', {...});
        // await Kafka.publish('analytics.payment.ticket_purchase.completed', {...});

        return {
            status: 'success',
            message: 'Ticket purchase completed successfully',
            data: {
                ticketPaymentId: ticketPayment._id,
                organizerId: ticketPayment.organizerId,
                guestId: ticketPayment.purchaserId,
                totalAmount: ticketPayment.totalAmount,
                paymentGatewayTransactionId: data.reference,
                isGroupPurchase: ticketPayment.isGroupPurchase,
                groupMembersEmails: ticketPayment.groupMemberEmails
            }
        };
    }
};
