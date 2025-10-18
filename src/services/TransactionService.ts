import { config } from '../config';
import { DISBURSEMENT_SOURCE, MAX_LIMIT, MAX_SKIP, TRANSFER_RECIPIENT_TYPE } from '../constants';
import {
    USER_ROLE,
    TRANS_TYPE,
    PAYMENT_GATEWAY,
    TRANS_STATUS,
    CURRENCY,
    PAYMENT_METHOD,
} from '../types/dtos';
import {
    createWithdrawalDto,
    DebitUserWallet,
    TransactionDto,
    UpdateTransactionDto,
} from '../dtos/transaction.dto';
import { ITransaction, Transaction, TransactionShape } from '../models/transaction';
import { FlwTemp } from '../models/flwtemp';
import { Withdrawal } from '../models/withdrawal';
import { Pin } from '../models/pin';
import { Wallet } from '../models/wallet';
import { PinService } from './PinService';
import { Payment } from './Payment';
import { WalletService } from './WalletService';
import { BeneficiaryService } from './BeneficiaryService';
import { PaystackDisbursementInput, Paystack, TransferRecipientInput } from './gateway/Paystack';
import { payReference } from '../utils/reference';
import { validatePaymentRequest } from '../utils/validators';
import { AppError } from '../errors/AppError';
import { paginatedResponse, response } from '../responses';
import { logger } from '../utils/logger';
import { StripeDisbursementInput } from './gateway/Stripe';
import { TransactionRepository } from '../repository/transaction.repository';


export interface ResolveBankDetails {
    accountNumber: string;
    bankCode: string;
}


function formatTransaction(
    doc: ITransaction | null | undefined
): ({ id: string } & TransactionShape) | null {
    if (!doc) return null;
    return {
        id: doc._id.toString(),
        // amount
        amount: doc.amount,
        currency: doc.currency,
        gateway_fee: doc.gateway_fee,
        settlementAmount: doc.settlementAmount,
        settlementCurrency: doc.settlementCurrency,

        // sender information
        senderName: doc.senderName,
        senderId: doc.senderId,
        senderEmail: doc.senderEmail,
        senderRole: doc.senderRole,
        senderWalletId: doc.senderWalletId,
        senderBalance: doc.senderBalance,
        // device information
        senderDevice: doc.senderDevice,

        // recipient information
        recipientName: doc.recipientName,
        recipientId: doc.recipientId,
        recipientEmail: doc.recipientEmail,
        recipientRole: doc.recipientRole,
        recipientWalletId: doc.recipientWalletId,
        recipientBalance: doc.recipientBalance,

        // transaction information
        settlementDate: doc.settlementDate,
        settlementStatus: doc.settlementStatus,
        description: doc.description,
        reference: doc.reference,
        payment_gateway: doc.payment_gateway,
        payment_method: doc.payment_method,
        transactionType: doc.transactionType,

        // security information
        isSuspicious: doc.isSuspicious,

        // metadata
        metadata: doc.metadata,
        createdAt: doc.createdAt,
        updatedAt: doc.updatedAt,
    };
}

export class TransactionService {
    static async updateTransaction(reference: string, trans: UpdateTransactionDto): Promise<response> {
        try {
            const transExists = await Transaction.findOne({ reference });
            if (!transExists) {
                throw new AppError(`Transaction does not exist for reference: ${reference}`, 400);
            }

            const updated = await Transaction.updateOne({ reference }, { $set: { ...trans } }, { new: true });

            return {
                status: true,
                message: 'Transaction updated successfully',
                data: updated
            };
        } catch (err: any) {
            return {
                status: false,
                message: 'An error occurred while updating the transaction',
                data: null
            };
        }
    }

    static async resolveBankAccount(dto: ResolveBankDetails): Promise<response> {
        try {
            const Payments = new Payment();
            const responseData = await Payments.resolveBankAccount(dto);

            if (responseData?.status) {
                return {
                    status: true,
                    message: 'Bank details resolved',
                    data: responseData.data,
                };
            }
            throw new AppError('An error occurred, please check your input');
        } catch (e: any) {
            if (e instanceof AppError) throw e;
            return {
                status: false,
                message: 'Unable to resolve bank account',
                data: null
            };
        }
    }

    static async getBankList(): Promise<response> {
        try {
            const Payments = new Payment();
            const responseData = await Payments.getBankList();

            if (responseData && responseData.length > 0) {
                return {
                    status: true,
                    message: 'Bank list retrieved successfully',
                    data: responseData,
                };
            };

            return {
                status: false,
                message: 'No bank data found',
                data: [],
            };
        } catch (e: any) {
            if (e instanceof AppError) throw e;
            return {
                status: false,
                message: 'Unable to fetch bank list',
                data: null
            };
        }
    }

    static async generateFlutterwaveSDKRef(userId: string, transactionId: string): Promise<response> {
        try {
            const transaction = await Transaction.findOne({ id: transactionId }).lean();
            if (!transaction) {
                throw new AppError('Transaction does not exist');
            }
            const reference = payReference(`${transaction.senderName}`, transaction.senderRole || USER_ROLE.GUEST);
            const flw = await FlwTemp.create({ reference, transactionId });

            return {
                status: true,
                message: 'SDK reference generated successfully',
                data: flw,
            };
        } catch (e: any) {
            return {
                status: false,
                message: 'Unable to generate SDK reference',
                data: null
            };
        }
    }

    static async disbursement(
        userId: string,
        userRole: USER_ROLE,
        userName: string,
        userEmail: string,
        reason: string,
        amount: number,
        currency: CURRENCY,
        beneficiaryId: string,
        userPin: string
    ): Promise<response> {
        try {
            const transactionType = TRANS_TYPE.WALLET_WITHDRAWAL;
            const payment_gateway = PAYMENT_GATEWAY.PAYSTACK;
            await validatePaymentRequest(userId, userRole, amount, currency, transactionType);

            const walletParams: any = {
                userId,
                userRole,
            };

            const wallet = await Wallet.findOne(walletParams);

            if (!wallet) {
                throw new AppError('Wallet not found');
            }

            const walletBalance = Number(wallet.balance[`${currency}`] || 0);
            if (walletBalance < amount) {
                throw new AppError('Insufficient funds in your wallet');
            }

            const pin = await Pin.findOne({ userId, walletId: wallet._id });

            if (!pin) {
                throw new AppError('Create transaction pin to proceed');
            }

            const isPinValid = await PinService.doesPinMatch(userId, wallet._id.toString(), userPin);
            if (!isPinValid) {
                throw new AppError('Invalid PIN');
            }

            const beneficiary = await BeneficiaryService.getBeneficiaryById(beneficiaryId);
            const input: TransactionDto = {
                // amount
                amount,
                currency,
                gateway_fee: 0,
                settlementCurrency: currency,

                // sender information
                senderName: userName,
                senderId: userId,
                senderEmail: userEmail,
                senderRole: userRole,
                senderWalletId: wallet.id,
                senderBalance: walletBalance - amount,
                // device information

                // recipient information
                recipientName: beneficiary.data.accountName,
                recipientId: beneficiary.data.userId,
                recipientEmail: beneficiary.data.userEmail,
                recipientRole: beneficiary.data.userRole,

                // transaction information
                settlementStatus: TRANS_STATUS.PENDING,
                description: `Withdrawal to ${beneficiary.data.accountNumber} - ${beneficiary.data.bankName}`,
                payment_method: PAYMENT_METHOD.WALLET,
                transactionType: TRANS_TYPE.PAYOUT,
                payment_gateway,

                // security information
                isSuspicious: false,

                // metadata
                metadata: {},
            }

            const transaction = await TransactionRepository.create(input);

            const debitPayload: DebitUserWallet = {
                transactionId: transaction.id,
                senderId: userId,
                senderRole: userRole,
            };

            if (currency === CURRENCY.NGN) {
                const input2: TransferRecipientInput = {
                    type: TRANSFER_RECIPIENT_TYPE,
                    name: beneficiary.data.accountName,
                    account_number: beneficiary.data.accountNumber,
                    bank_code: beneficiary.data.bankCode,
                    currency,
                };
                const paystack = new Paystack();
                const recipient = await paystack.transferRecipient(input2);

                if (!recipient.status) {
                    throw new AppError(recipient.message || 'Something wrong went while initiating withdrawer');
                }

                const input3: PaystackDisbursementInput = {
                    source: DISBURSEMENT_SOURCE,
                    reason,
                    amount: Number(amount),
                    recipient: recipient.data.recipient_code,
                };

                const Payments = new Payment();
                const responseData = await Payments.disburse(PAYMENT_GATEWAY.PAYSTACK, input3);

                const withDrawPayload: createWithdrawalDto = {
                    amount,
                    reason,
                    targetBankAccount: {
                        accountNumber: beneficiary.data.accountNumber,
                        accountName: recipient.data.details.account_name,
                        bankCode: beneficiary.data.bankCode,
                        bankName: recipient.data.details.bank_name,
                        stripeAccountId: null
                    },
                    currency,
                    status: responseData.data.status,
                    payment_gateway,
                    transferCode: responseData.data.transfer_code,
                    reference: responseData.data.reference,
                    userId,
                    userRole,
                    walletId: wallet.id,
                };

                await Withdrawal.create(withDrawPayload);
                await WalletService.debitUserWallet(debitPayload);

                if (responseData?.status) {
                    return {
                        status: true,
                        message: 'Withdrawal was successful',
                        data: responseData.data,
                    };
                } else {
                    logger.error(`Disbursement error: ${responseData.message}`);
                    throw new AppError("Something went wrong while processing withdrawal");
                }
            } else if (currency === CURRENCY.USD) {
                const stripeAccountId = beneficiaryId;
                const input: StripeDisbursementInput = {
                    amount: Number(amount),
                    currency,
                    destination: stripeAccountId,
                    description: reason,
                    metadata: { transactionId: transaction.id },
                };

                const Payments = new Payment();
                const responseData = await Payments.disburse(PAYMENT_GATEWAY.STRIPE, input);

                const withDrawPayload: createWithdrawalDto = {
                    amount,
                    reason,
                    targetBankAccount: {
                        accountNumber: null,
                        accountName: null,
                        bankCode: null,
                        bankName: null,
                        stripeAccountId
                    },
                    currency,
                    status: "success",
                    payment_gateway,
                    transferCode: "none",
                    reference: responseData.id,
                    userId,
                    userRole,
                    walletId: wallet.id,
                };

                await Withdrawal.create(withDrawPayload);
                await WalletService.debitUserWallet(debitPayload);

                if (responseData?.status) {
                    return {
                        status: true,
                        message: 'Withdrawal was successful',
                        data: responseData.data,
                    };
                } else {
                    throw new AppError(responseData.message || 'Something went while resolving bank list');
                }
            } else {
                throw new AppError('Only NGN and USD withdrawals are supported at the moment');
            }
        } catch (err: any) {
            logger.error(`Disbursement error: ${err.message}`);
            throw new AppError(err.message || 'An unexpected error occurred during disbursement');
        }
    }

    static async adminDisbursement(
        userId: string,
        userRole: USER_ROLE,
        userName: string,
        reason: string,
        amount: number,
        currency: CURRENCY,
        accountNumber?: string,
        accountName?: string,
        bankCode?: string,
        stripeAccountId?: string,
    ): Promise<response> {
        try {
            const transactionType = TRANS_TYPE.WALLET_WITHDRAWAL;
            const payment_gateway = PAYMENT_GATEWAY.PAYSTACK;
            const senderId = config.payme.user_id;
            const senderRole = USER_ROLE.PLATFORM;
            const senderName = config.payme.platform_email;
            await validatePaymentRequest(senderId, senderRole, amount, currency, transactionType);

            const walletParams: any = {
                userId,
                userRole,
            };

            const wallet = await Wallet.findOne(walletParams);

            if (!wallet) {
                throw new AppError('Wallet not found');
            }

            const walletBalance = Number(wallet.balance[`${currency}`] || 0);
            if (walletBalance < amount) {
                throw new AppError('Insufficient funds in users your wallet');
            }

            const input: TransactionDto = {
                // amount
                amount,
                currency,
                gateway_fee: 0,
                settlementCurrency: currency,

                // sender information
                senderName: config.payme.platform_name,
                senderId: config.payme.user_id,
                senderEmail: config.payme.platform_email,
                senderRole: USER_ROLE.PLATFORM,
                senderWalletId: wallet.id,
                senderBalance: walletBalance - amount,
                // device information

                // recipient information
                recipientName: userName,
                recipientId: userId,
                recipientEmail: "",
                recipientRole: userRole,
                recipientWalletId: wallet.id,
                recipientBalance: walletBalance - amount,

                // transaction information
                settlementStatus: TRANS_STATUS.PENDING,
                description: `Withdrawal to ${accountNumber} by admin`,
                payment_gateway: PAYMENT_GATEWAY.PAYSTACK,
                payment_method: PAYMENT_METHOD.WALLET,
                transactionType: TRANS_TYPE.PAYOUT,

                // security information
                isSuspicious: false,

                // metadata
            }

            const transaction = await TransactionRepository.create(input);

            const debitPayload: DebitUserWallet = {
                transactionId: transaction.id,
                senderId: userId,
                senderRole: userRole,
            };

            if (currency === CURRENCY.NGN) {
                if (!accountNumber || !accountName || !bankCode) {
                    throw new AppError('Account number, account name and bank code are required for NGN disbursement');
                };

                const input2: ResolveBankDetails = {
                    accountNumber,
                    bankCode,
                };

                const payment = new Payment();
                const verify = await payment.resolveBankAccount(input2);

                if (!verify.status) {
                    return {
                        message: "Unable to verify bank details. Please check and try again.",
                        status: false,
                        data: null
                    }
                }

                const input3: TransferRecipientInput = {
                    type: TRANSFER_RECIPIENT_TYPE,
                    name: accountName,
                    account_number: accountNumber,
                    bank_code: bankCode,
                    currency,
                };
                const paystack = new Paystack();
                const recipient = await paystack.transferRecipient(input3);

                if (!recipient.status) {
                    throw new AppError(recipient.message || 'Something went while initiating withdrawer');
                }

                const input4: PaystackDisbursementInput = {
                    source: DISBURSEMENT_SOURCE,
                    reason: reason,
                    amount: Number(amount),
                    recipient: recipient.data.recipient_code,
                };

                const Payments = new Payment();
                const responseData = await Payments.disburse(PAYMENT_GATEWAY.PAYSTACK, input4);

                const withDrawPayload: createWithdrawalDto = {
                    amount,
                    reason: reason,
                    targetBankAccount: {
                        accountNumber: accountNumber,
                        accountName: recipient.data.details.account_name,
                        bankCode: bankCode,
                        bankName: recipient.data.details.bank_name,
                        stripeAccountId: null
                    },
                    currency,
                    status: responseData.data.status,
                    payment_gateway,
                    transferCode: responseData.data.transfer_code,
                    reference: responseData.data.reference,
                    userId: userId,
                    userRole: userRole,
                    walletId: wallet.id,
                };

                await Withdrawal.create(withDrawPayload);
                await WalletService.debitUserWallet(debitPayload);

                if (responseData?.status) {
                    return {
                        status: true,
                        message: 'Withdrawal was successful',
                        data: responseData.data,
                    };
                } else {
                    logger.error(`Admin disbursement error: ${responseData.message}`);
                    throw new AppError("Something went wrong while processing withdrawal by admin");
                }
            } else if (currency === CURRENCY.USD) {
                if (!stripeAccountId) {
                    throw new AppError('Stripe Account ID is required for USD disbursement');
                }

                const input: StripeDisbursementInput = {
                    amount: Number(amount),
                    currency,
                    destination: stripeAccountId,
                    description: reason,
                    metadata: { transactionId: transaction.id },
                };

                const Payments = new Payment();
                const responseData = await Payments.disburse(PAYMENT_GATEWAY.STRIPE, input);

                const withDrawPayload: createWithdrawalDto = {
                    amount,
                    reason: reason,
                    targetBankAccount: {
                        accountNumber: null,
                        accountName: null,
                        bankCode: null,
                        bankName: null,
                        stripeAccountId
                    },
                    currency,
                    status: "success",
                    payment_gateway,
                    transferCode: "none",
                    reference: responseData.id,
                    userId: userId,
                    userRole: userRole,
                    walletId: wallet.id,
                };

                await Withdrawal.create(withDrawPayload);
                await WalletService.debitUserWallet(debitPayload);

                if (responseData?.status) {
                    return {
                        status: true,
                        message: 'Withdrawal was successful',
                        data: responseData.data,
                    };
                } else {
                    throw new AppError(responseData.message || 'Something went while resolving bank list');
                }
            } else {
                throw new AppError('Only NGN and USD withdrawals are supported at the moment');
            }
        } catch (err: any) {
            return {
                status: false,
                message: 'An unexpected error occurred during admin disbursement',
                data: null
            };
        }
    }

    static async findAllTransactionsPaginated(skip = 0, limit = 10, query?: any): Promise<paginatedResponse> {
        try {
            const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), MAX_LIMIT);
            const safeSkip = Math.min(Math.max(Number(skip) || 0, 0), MAX_SKIP);

            const transactions = await Transaction.find(query)
                .sort({ _id: -1 })
                .skip(safeSkip)
                .limit(safeLimit)
                .lean();
            const formatted = transactions.map(formatTransaction);
            const total = await Transaction.countDocuments(query);

            return {
                status: true,
                message: 'Transaction list',
                data: {
                    total,
                    limit,
                    skip,
                    items: formatted,
                },
            };
        } catch (err: any) {
            return {
                message: 'Error fetching cards',
                status: false,
                data: {
                    total: 0,
                    limit,
                    skip,
                    items: [],
                },
            };
        }
    };
}
