import { format } from 'date-fns';
import mongoose from 'mongoose';
import { formatAmount } from '../utils/reference';
import { logger } from '../utils/logger';
import { publishEvent } from '../utils/publishEvent';
import { calculateGatewayFee } from '../utils/calculateFees';
import { validatePaymentGatewayChoice, validatePaymentRequest } from '../utils/validators';
import { Wallet } from '../models/wallet';
import { Pin } from '../models/pin';
import { Transaction } from '../models/transaction';
import { FlwTemp } from '../models/flwtemp';
import {
    CURRENCY,
    WALLET_STATUS,
    TRANS_STATUS,
    USER_ROLE,
    PAYMENT_GATEWAY,
    TRANS_TYPE
} from '../types/dtos';
import {
    CreditUserWallet,
    DebitUserWallet,
    TransactionDto,
    UpdateTransactionDto
} from '../dtos/transaction.dto';
import { AppError } from '../errors/AppError';
import { response } from '../responses';
import { Payment } from './Payment';
import { TransactionRepository } from '../repository/transaction.repository';


export interface HandleWalletTopUp {
    transactionId: string;
    recipientId: string;
    recipientRole: USER_ROLE;
    settlementAmount: number;
};

export interface HandleWalletWithdrawal {
    transactionId: string;
    senderId: string;
    senderRole: USER_ROLE;
};

export class WalletService {
    static async getOrCreateWallet(userId: string, userRole: USER_ROLE): Promise<response> {
        try {
            let wallet = await Wallet.findOne({
                userId,
                userRole
            });

            if (!wallet) {
                wallet = await Wallet.create({
                    userId,
                    userRole,
                    balance: {
                        NGN: 0,
                        USD: 0,
                        ETH: 0,
                    },
                    status: WALLET_STATUS.ACTIVE,
                    isActive: true,
                });
            }

            const pin = await Pin.findOne({ userId, walletId: wallet.id });
            const hasPin = Boolean(pin);

            return {
                message: 'Fetched wallet successfully',
                status: true,
                data: { ...wallet.toObject(), hasPin },
            };
        } catch (err: any) {
            logger.error('Unable to get or create wallet', { meta: err });
            throw new AppError('Unable to get or create wallet');
        }
    };

    static async generateWalletTopUpCheckout(
        amount: number,
        email: string,
        name: string,
        userId: string,
        userRole: USER_ROLE,
        currency: CURRENCY,
        payment_gateway: PAYMENT_GATEWAY,
    ): Promise<response> {
        try {
            const transactionType = TRANS_TYPE.WALLET_TOPUP;
            const gatewayFee: number = await calculateGatewayFee(amount, payment_gateway);
            const totalAmount = amount + gatewayFee;
            await validatePaymentRequest(userId, userRole, totalAmount, currency, transactionType);
            validatePaymentGatewayChoice(payment_gateway, currency);

            const input: TransactionDto = {
                // amount
                amount: totalAmount,
                currency: currency,
                settlementCurrency: currency,

                // sender information
                senderName: name,
                senderId: userId,
                senderEmail: email,
                senderRole: userRole,

                // recipient information
                recipientName: name,
                recipientId: userId,
                recipientEmail: email,
                recipientRole: userRole,

                // transaction information
                settlementStatus: TRANS_STATUS.PENDING,
                description: "",
                payment_gateway: payment_gateway,
                transactionType,

                // security information
                isSuspicious: false,

                // metadata
                metadata: {}
            };
            const transaction = await TransactionRepository.create(input);

            const Payments = new Payment();
            const res = await Payments.generateCheckoutURL(payment_gateway, {
                amount,
                email,
                name,
                userRole,
                currency,
                transactionId: transaction.id
            });

            if (!res.status) {
                try {
                    await transaction.deleteOne();
                } catch (deleteErr) {
                    logger.error('Failed to delete failed transaction', { meta: deleteErr });
                    throw new AppError("Failed to delete failed transaction");
                }

                logger.error('Failed to create checkout URL', { meta: res.message });
                throw new AppError(
                    res.message || `Failed to create checkout URL for ${payment_gateway}`
                );
            }

            if (payment_gateway === PAYMENT_GATEWAY.FLUTTERWAVE) {
                await FlwTemp.create({
                    userId,
                    userRole,
                    reference: res.ref,
                });
            }

            transaction.metadata.checkouturl = res.url;
            await transaction.save();

            return {
                message: 'Checkout URL generated successfully',
                status: true,
                data: {
                    payment_gateway,
                    url: res.url,
                }
            };

        } catch (err: any) {
            logger.error('Error generating payment checkout url', { meta: err });
            throw new AppError(err.message || 'An unexpected error occurred when trying to generate payment checkout url');
        }
    };

    static async handleWalletTopup(data: HandleWalletTopUp): Promise<response> {
        try {
            const creditUserData: CreditUserWallet = {
                transactionId: data.transactionId,
                recipientId: data.recipientId,
                recipientRole: data.recipientRole,
                settlementAmount: data.settlementAmount,
            };

            await WalletService.creditUserWallet(creditUserData);

            // await publishEvent('payment.ticket.purchase.completed', {
            //     ticketPaymentId: ticketPayment._id, 
            //     guestId: ticketPayment.purchaserId,
            //     totalAmount: ticketPayment.totalAmount,
            //     paymentGatewayTransactionId: ticketPayment.paymentGatewayTransactionId,
            //     isGroupPurchase: ticketPayment.isGroupPurchase,
            //     groupMembersEmails: ticketPayment.groupMemberEmails
            // }, 
            // ''
            // );

            return {
                message: 'Wallet Topup completed successfully',
                status: true,
                data: null
            };
        } catch (err: any) {
            logger.error(err);
            return {
                message: 'Unable to process wallet topup',
                status: false,
                data: null
            };
        }
    };

    static async handleWalletWithdrawal(data: HandleWalletWithdrawal): Promise<response> {
        try {
            const debitUserData: DebitUserWallet = {
                transactionId: data.transactionId,
                senderId: data.senderId,
                senderRole: data.senderRole,
            };

            await WalletService.debitUserWallet(debitUserData);

            // await publishEvent('payment.ticket.purchase.completed', {
            //     ticketPaymentId: ticketPayment._id, 
            //     guestId: ticketPayment.purchaserId,
            //     totalAmount: ticketPayment.totalAmount,
            //     paymentGatewayTransactionId: ticketPayment.paymentGatewayTransactionId,
            //     isGroupPurchase: ticketPayment.isGroupPurchase,
            //     groupMembersEmails: ticketPayment.groupMemberEmails
            // }, 
            // ''
            // );

            return {
                message: 'Wallet Withdrawal completed successfully',
                status: true,
                data: null
            };
        } catch (err: any) {
            logger.error("Wallet withdrawal error:", err);
            throw new AppError('Unable to process wallet withdrawal');
        }
    }

    static async creditUserWallet(dto: CreditUserWallet): Promise<response> {
        const session = await mongoose.startSession();
        session.startTransaction();

        try {
            const query: Record<string, any> = {
                userId: dto.recipientId,
                userRole: dto.recipientRole,
                isActive: true
            };

            const wallet = await Wallet.findOne(query);
            if (!wallet) {
                throw new AppError('User wallet not found or is not active', 404);
            };

            const trans = await Transaction.findById(dto.transactionId);
            if (!trans) {
                throw new AppError('Transaction not found', 404);
            }

            const currentBalance = Number(wallet.balance[trans.settlementCurrency] || 0);
            const newBalance = currentBalance + dto.settlementAmount;

            const updateTransaction: UpdateTransactionDto = {
                // amount
                settlementAmount: dto.settlementAmount,
                // sender information
                senderWalletId: wallet.id,
                senderBalance: newBalance,
            }

            const currencyKey = `balance.${trans.settlementCurrency}`;

            // Cedit wallet
            await Wallet.updateOne(
                query,
                {
                    $inc: { [currencyKey]: dto.settlementAmount },
                    $set: { updatedAt: new Date(), balanceUpdatedAt: new Date() },
                },
                { session }
            );

            // Update transaction
            trans.set(updateTransaction);
            await trans.save({ session });

            await session.commitTransaction();
            session.endSession();

            // Trigger post-credit notification
            const disUser = {
                userId: wallet.userId,
                userRole: dto.recipientRole,
            }
            // this.creditNotification(disUser, transaction);

            return {
                message: 'Wallet credited successfully',
                status: true,
                data: null
            };
        } catch (err: any) {
            await session.abortTransaction();
            session.endSession();
            return { status: false, message: 'Unable to complete credit transaction', data: null };
        } finally {
            session.endSession();
        }
    };

    static async debitUserWallet(dto: DebitUserWallet): Promise<response> {
        const session = await mongoose.startSession();
        session.startTransaction();

        try {
            const query: Record<string, any> = {
                userId: dto.senderId,
                userRole: dto.senderRole,
                isActive: true
            };

            const wallet = await Wallet.findOne(query);
            if (!wallet) {
                throw new AppError('User wallet not found or is not active', 404);
            };

            const trans = await Transaction.findById(dto.transactionId);
            if (!trans) {
                throw new AppError('Transaction not found', 404);
            }

            const currentBalance = Number(wallet.balance[trans.currency] || 0);
            const newBalance = currentBalance - trans.amount;

            if (trans.amount > currentBalance) {
                throw new AppError('Insufficient funds for this transaction', 400);
            }

            const updateTransaction: UpdateTransactionDto = {
                // amount
                // recipient information
                recipientWalletId: wallet.id,
                recipientBalance: newBalance,
            }

            const currencyKey = `balance.${trans.currency}`;

            // Debit wallet
            await Wallet.updateOne(
                query,
                {
                    $inc: { [currencyKey]: trans.amount },
                    $set: { updatedAt: new Date(), balanceUpdatedAt: new Date() },
                },
                { session }
            );

            // Create transaction
            trans.set(updateTransaction);
            await trans.save({ session });

            await session.commitTransaction();
            session.endSession();

            // Trigger post-debit notification
            const disUser = {
                userId: dto.senderId,
                userRole: dto.senderRole,
            };
            // this.debitNotification(disUser, transaction);

            return {
                message: 'Wallet debited successfully',
                status: true,
                data: null
            };
        } catch (err: any) {
            await session.abortTransaction();
            session.endSession();
            return { message: 'Unable to complete debit transaction', status: false, data: null };
        } finally {
            session.endSession();
        }
    };

    private static async creditNotification(user: any, trans: any): Promise<void> {
        try {
            const notificationTitle = 'Wallet credited';
            const notificationBody = `${format(new Date(), 'MMM dd, yyyy')} Wallet credited with ₦${formatAmount(
                trans.amount,
            )}`;

            await publishEvent('send-push-notification', {
                notificationBody,
                notificationTitle,
                pushId: user.pushId,
                extraData: {
                    userId: user.userId,
                    userRole: user.userRole,
                    notificationType: 'wallet_credit',
                    amount: trans.amount,
                    walletId: trans.walletId,
                    transactionId: trans.transactionId,
                },
            },
                ''
            );
        } catch (error) {
            logger.error(error);
        }
    };

    private static async debitNotification(user: any, trans: any): Promise<void> {
        try {
            const notificationTitle = 'Wallet debited';
            const notificationBody = `${format(new Date(), 'MMM dd, yyyy')} Wallet debited by ₦${formatAmount(
                trans.amount,
            )}`;

            await publishEvent('send-push-notification', {
                notificationBody,
                notificationTitle,
                pushId: user.pushId,
                extraData: {
                    userId: user.userId,
                    userRole: user.userRole,
                    notificationType: 'wallet_debit',
                    amount: trans.amount,
                    walletId: trans.walletId,
                    transactionId: trans.transactionId,
                },
            },
                ''
            );
        } catch (error) {
            logger.error(error);
        }
    };

    async getBalance(userId: string, userRole: string): Promise<response> {
        try {
            const wallet = await Wallet.findOne({ userId, userRole });
            return { status: true, message: 'Balance fetched successfully', data: wallet?.balance ?? 0 };
        } catch (err: any) {
            logger.error(err);
            return { status: false, message: 'Unable to fetch balance', data: null };
        }
    };

    async findWallet(query: any): Promise<response> {
        try {
            const wallet = await Wallet.findOne(query);
            return { status: true, message: 'Wallet fetched successfully', data: wallet };
        } catch (err: any) {
            logger.error(err);
            return { status: false, message: 'Unable to fetch wallet', data: null };
        }
    };
}
