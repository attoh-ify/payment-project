import bcrypt from 'bcrypt';
import { CARD_PAYMENT_PROCESSING_DELAY_MS, MAX_LIMIT, MAX_SKIP, SALT_ROUNDS } from '../constants';
import { CreditUserWallet, TransactionDto } from '../dtos/transaction.dto';
import { AppError } from '../errors/AppError';
import { Card, ICard } from '../models/card';
import { Transaction } from '../models/transaction';
import { paginatedResponse, response } from '../responses';
import { Payment, ChargeCardDto } from './Payment';
import { WalletService } from './WalletService';
import { CURRENCY, PAYMENT_GATEWAY, PAYMENT_METHOD, TRANS_STATUS, TRANS_TYPE, USER_ROLE } from '../types/dtos';
import { delay } from '../utils/reference';
import { validatePaymentRequest } from '../utils/validators';
import { logger } from '../utils/logger';
import { calculateGatewayFee } from '../utils/calculateFees';
import { TransactionRepository } from '../repository/transaction.repository';


interface card {
  id: string;
  name: string,
  bank: string,
  email: string,
  country: string,
  cardType: string,
  lastFour: string,
  isDefault: boolean,
  expiryMonth: string,
  expiryYear: string,
  isActive: boolean,
  platform: string,
  createdAt?: Date;
  updatedAt?: Date;
};

function formatCard(doc: ICard | null | undefined): card | null {
  if (!doc) return null;
  return {
    id: doc._id.toString(),
    name: doc.name,
    bank: doc.bank,
    email: doc.email,
    country: doc.country,
    cardType: doc.cardType,
    lastFour: doc.lastFour,
    isDefault: doc.isDefault,
    expiryMonth: doc.expiryMonth,
    expiryYear: doc.expiryYear,
    isActive: doc.isActive,
    platform: doc.platform,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export interface HandleCardTokenization {
  transactionId: string;
  reference: string;
  recipientId: string;
  recipientRole: USER_ROLE;
  senderEmail: string;
  settlementAmount: number;
  authorization: Record<string, any>;
}

export class CardService {
  static async addCard(
    userId: string,
    userRole: USER_ROLE,
    name: string,
    bank: string,
    email: string,
    token: string,
    country: string,
    cardType: string,
    lastFour: string,
    authModel: object,
    signature: string,
    expiryYear: string,
    platform: string,
    expiryMonth: string,
    reference?: string,
    isDefault?: boolean,
    isActive?: boolean
  ): Promise<response> {
    try {
      const cards = await Card.find({ userId }).lean();

      let isDefault = true;

      for (const card of cards) {
        const match = await bcrypt.compare(signature, card.signature);
        if (card.isDefault) {
          isDefault = false;
        }

        if (match) {
          return {
            message: 'Card already exists.',
            status: true,
            data: formatCard(card)
          };
        };
      }

      const hashedSignature = await bcrypt.hash(signature, SALT_ROUNDS);

      const input = {
        name,
        bank,
        email,
        token,
        country,
        cardType,
        lastFour,
        authModel,
        signature: hashedSignature,
        reference,
        userId,
        userRole,
        isDefault,
        isActive,
        platform,
        expiryYear,
        expiryMonth
      };
      const newCard = await Card.create(input);

      return {
        message: 'A new card was created',
        status: true,
        data: formatCard(newCard),
      };
    } catch (err: any) {
      logger.error('Error adding new card', { meta: err });
      throw new AppError('An error occurred while adding card');
    }
  }

  static async findAllCardsPaginated(skip = 0, limit = 10, query = {}): Promise<paginatedResponse> {
    try {
      const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), MAX_LIMIT);
      const safeSkip = Math.min(Math.max(Number(skip) || 0, 0), MAX_SKIP);

      const cards = await Card.find(query)
        .sort({ _id: -1 })
        .skip(safeSkip)
        .limit(safeLimit)
        .lean();
      const formatted = cards.map(formatCard);
      const total = await Card.countDocuments(query);

      return {
        message: 'Users card list',
        status: true,
        data: {
          total,
          limit,
          skip,
          items: formatted,
        },
      };
    } catch (err: any) {
      logger.error('Error fetching cards', { meta: err });
      throw new AppError('Error fetching cards');
    }
  }

  static async payWithCard(userId: string, userRole: USER_ROLE, recipientName: string, recipientId: string, recipientEmail: string, recipientRole: USER_ROLE, transactionType: TRANS_TYPE, cardId: string, amount: number, settlementCurrency: CURRENCY): Promise<response> {
    try {
      const card = await Card.findOne({
        _id: cardId,
        userId,
      }).lean();

      if (!card) {
        logger.warn(`Card not found for userId: ${userId}, cardId: ${cardId}`);
        throw new AppError('Card not found for the user');
      };

      if (!card.isActive) {
        logger.warn(`Inactive card used for payment. userId: ${userId}, cardId: ${cardId}`);
        throw new AppError('Card is not active for transactions');
      };

      if (!amount || Number(amount) <= 0) {
        logger.warn(`Invalid payment amount: ${Number(amount)} for userId: ${userId}`);
        throw new AppError('Invalid payment amount');
      };

      const payment_gateway = card.platform;
      const gatewayFeeNum = await calculateGatewayFee(Number(amount), payment_gateway);
      const totalAmount = Number(amount) + gatewayFeeNum;
      const currency = CURRENCY.NGN;

      await validatePaymentRequest(userId, userRole, totalAmount, currency, transactionType);

      const input: TransactionDto = {
        // amount
        amount: totalAmount,
        currency,
        settlementCurrency,

        // sender information
        senderName: card.name,
        senderId: card.userId,
        senderEmail: card.email,
        senderRole: card.userRole,
        // device information
        senderDevice: {},

        // recipient information
        recipientName,
        recipientId,
        recipientEmail,
        recipientRole,

        // transaction information
        settlementStatus: TRANS_STATUS.PENDING,
        description: "",
        payment_gateway: PAYMENT_GATEWAY.PAYSTACK,
        payment_method: PAYMENT_METHOD.CARD,
        transactionType,

        // security information
        isSuspicious: false,
      }
      const transaction = await TransactionRepository.create(input);

      const input2: ChargeCardDto = {
        name: card.name,
        email: card.email,
        token: card.token,
        amount,
        metadata: {
          transactionId: transaction.id,
        },
      };

      const payments = new Payment();
      const debitResponse = await payments.chargeCard(payment_gateway, input2);

      await delay(CARD_PAYMENT_PROCESSING_DELAY_MS);

      // handle pay with card response properly with an external function

      if (!debitResponse.status) {
        logger.warn(`Card payment failed for userId: ${userId}, cardId: ${cardId}, reason: ${debitResponse.message}`);
        throw new AppError(debitResponse.message || 'Card payment failed');
      }

      return {
        message: 'Payment processing successful',
        status: true,
        data: debitResponse
      };
    } catch (err: any) {
      logger.error('Error processing card payment', { meta: err });
      throw new AppError(err.message || 'An error occurred while processing card payment');
    }
  }

  static async addCardCheckout(
    userId: string,
    userRole: USER_ROLE,
    name: string,
    email: string
  ): Promise<response> {
    const payment_gateway = PAYMENT_GATEWAY.PAYSTACK;
    const currency = CURRENCY.NGN;
    const amount = 5000;
    const transactionType = TRANS_TYPE.WALLET_TOPUP;
    await validatePaymentRequest(userId, userRole, amount, currency, transactionType);

    const input: TransactionDto = {
      // amount
      amount,
      currency,
      settlementCurrency: currency,

      // device information
      senderDevice: {},

      // recipient information
      recipientName: name,
      recipientId: userId,
      recipientEmail: email,
      recipientRole: userRole,

      // transaction information
      settlementStatus: TRANS_STATUS.PENDING,
      description: "",
      payment_gateway,
      payment_method: PAYMENT_METHOD.CARD,
      transactionType: TRANS_TYPE.CARD_TOKENIZATION,

      // security information
      isSuspicious: false,

      // metadata
      metadata: {},
    };
    const transaction = await TransactionRepository.create(input);

    const Payments = new Payment();
    const res = await Payments.generateCheckoutURL(payment_gateway, {
      amount, //N50
      channels: ['card'],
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
        throw new AppError('Failed to create checkout URL and cleanup failed transaction');
      }

      logger.error(`Failed to create checkout URL for ${payment_gateway}`, { meta: res.message });
      throw new AppError(res.message || `Failed to create checkout URL for ${payment_gateway}`);
    }

    transaction.metadata.checkouturl = res.url;
    await transaction.save();

    return {
      message: 'Add card checkout URL generated successfully',
      status: true,
      data: {
        payment_gateway,
        url: res.url,
      }
    };
  }

  static async cardById(cardId: string): Promise<response> {
    try {

      const card = await Card.findById({ _id: cardId }).lean();

      if (!card) {
        logger.warn(`Card not found with id: ${cardId}`);
        throw new AppError('Card not found', 404);
      }

      return {
        message: 'User card details',
        status: true,
        data: formatCard(card),
      };
    } catch (err: any) {
      logger.error('Error fetching card by ID', { meta: err });
      throw new AppError(err.message || 'An error occurred while fetching card details', 500);
      return {
        message: 'An error occurred while processing card payment',
        status: false,
        data: null,
      };
    }
  }

  static async removeCard(cardId: string, userId: string): Promise<response> {
    try {
      const card = await Card.findOne({ _id: cardId, userId }).lean();

      if (!card) {
        logger.warn(`Card not found or does not belong to user. userId: ${userId}, cardId: ${cardId}`);
        throw new AppError('User card not found', 404);
      }

      await card.deleteOne();

      return {
        message: 'User card was deleted',
        status: true,
        data: formatCard(card),
      };
    } catch (err: any) {
      logger.error('Error deleting user card', { meta: err });
      throw new AppError(err.message || 'Failed to delete user card', 500);
    }
  }

  static async handleCardTokenizationPaystack(data: HandleCardTokenization): Promise<response> {
    try {
      const authData = data.authorization;
      const reference = data.reference;

      const creditUserTransaction: CreditUserWallet = {
        transactionId: data.transactionId,
        recipientId: data.recipientId,
        recipientRole: data.recipientRole,
        settlementAmount: data.settlementAmount,
      };

      await WalletService.creditUserWallet(creditUserTransaction);

      if (authData.reusable) {
        const name = authData.account_name || 'unknown';
        const bank = authData.bank;
        const email = data.senderEmail;
        const token = authData.authorization_code;
        const country = authData.country_code;
        const cardType = authData.card_type.trim();
        const lastFour = authData.last4;
        const authModel = authData;
        const signature = authData.signature;
        const isActive = true;
        const platform = PAYMENT_GATEWAY.PAYSTACK;
        const expiryYear = authData.exp_year;
        const expiryMonth = authData.exp_month;
        const userId = data.recipientId;
        const userRole = data.recipientRole;

        const card = await CardService.addCard(
          userId,
          userRole,
          name,
          bank,
          email,
          token,
          country,
          cardType,
          lastFour,
          authModel,
          signature,
          expiryYear,
          platform,
          expiryMonth,
          reference,
          false,
          isActive
        );

        if (card.status) {
          // TODO refund charge

          //TODO send push message

          return {
            message: 'Card tokenization completed successfully',
            status: true,
            data: card.data
          };
        }
      }

      logger.warn(`Card tokenization not reusable or failed to save card for userId: ${data.recipientId}`);
      throw new AppError('This card can not be tokenized');
    } catch (err: any) {
      logger.error('Error during card tokenization', { meta: err });
      throw new AppError(err.message || 'Error during card tokenization', 500);
    }
  }
}
