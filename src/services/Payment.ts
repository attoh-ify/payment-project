import { AppError } from '@payme/shared-lib';
import { createReference, payReference } from '../utils/reference';
import { checkoutUrlDto } from '../dtos/transaction.dto';
import { ResolveBankDetails } from './TransactionService';
import { Paystack } from './gateway/Paystack';
import { Flutterwave } from './gateway/Flutterwave';
import { Stripe } from './gateway/Stripe';
import { PAYMENT_GATEWAY, TRANS_STATUS } from '../types/dtos';
import { logger } from '../utils/logger';


export interface ChargeCardDto {
  name?: string;
  email: string;
  token: string;
  amount: number;
  reference?: string;
  customerId?: string;
  metadata: Record<string, any>;
}

export interface verifyTransactionDTO {
  reference: string;
  expectedAmount: number;
  expectedCurrency: string;
}

export interface verifyTransactionResult {
  status: TRANS_STATUS;
  reason: string;
}

export class Payment {
  constructor() { }

  public verifyTransaction = async (platform: PAYMENT_GATEWAY, input: verifyTransactionDTO): Promise<verifyTransactionResult> => {
    let response: verifyTransactionResult;
    switch (platform) {
      case PAYMENT_GATEWAY.PAYSTACK:
        const paystack = new Paystack(input.reference);
        response = await paystack.verifyTransaction(input);
        break;
      case PAYMENT_GATEWAY.FLUTTERWAVE:
        const flutterwave = new Flutterwave();
        response = await flutterwave.verifyTransaction(input);
        break;
      case PAYMENT_GATEWAY.STRIPE:
        const stripe = new Stripe();
        response = await stripe.verifyTransaction(input);
        break;
      default:
        response = {
          status: TRANS_STATUS.FAILED,
          reason: "Unknown payment gateway called for verification"
        };
    }

    return response;
  };

  public generateCheckoutURL = async (payment_gateway: PAYMENT_GATEWAY, input: checkoutUrlDto) => {
    let response: any;
    switch (payment_gateway) {
      case PAYMENT_GATEWAY.PAYSTACK:
        response = await this.paystackCheckoutURL(input);
        break;
      case PAYMENT_GATEWAY.FLUTTERWAVE:
        response = await this.flutterwaveCheckoutURL(input);
        break;
      case PAYMENT_GATEWAY.STRIPE:
        response = await this.stripeCheckoutURL(input);
        break;
      default:
        response = null;
    }

    return response;
  };

  public resolveBankAccount = async (input: ResolveBankDetails) => {
    try {
      const paystack = new Paystack();
      return await paystack.verifyBankAccountDetails(
        input.accountNumber,
        input.bankCode,
      );
    } catch (error: any) {
      logger.error(`Resolve bank account error: ${error.message}`);
      throw new AppError(error.message || 'Could not resolve bank account details');
    };
  };

  public getBankList = async () => {
    try {
      const paystack = new Paystack();
      return await paystack.getBankList();
    } catch (error: any) {
      logger.error(`Get bank list error: ${error.message}`);
      throw new AppError(error.message || 'Could not fetch bank list');
    }
  };

  public disburse = async (payment_gateway: PAYMENT_GATEWAY, input: any) => {
    let response: any;
    switch (payment_gateway) {
      case PAYMENT_GATEWAY.PAYSTACK:
        const paystack = new Paystack();
        response = await paystack.transferFunds(input);
        break;
      case PAYMENT_GATEWAY.FLUTTERWAVE:
        throw new AppError('Flutterwave disbursements are not yet supported');
      case PAYMENT_GATEWAY.STRIPE:
        const stripe = new Stripe();
        response = await stripe.transferFunds(input)
        break;
      default:
        response = null;
    }

    return response;
  };

  public chargeCard = async (payment_gateway: PAYMENT_GATEWAY, chargeData: ChargeCardDto) => {
    if (payment_gateway === PAYMENT_GATEWAY.PAYSTACK) {
      const reference = createReference();
      chargeData.reference = reference;

      await new Paystack(reference).chargeCard(chargeData).catch((e) => {
        logger.error(`Paystack charge card error: ${e.message}`);
        throw new AppError(e?.message || 'Could not charge your account. Please try again')
      });

      return {
        status: true,
        data: reference,
        message: 'Card was successfully charged. Payment is being processed',
      };
    } else {
      logger.error('Flutterwave and Stripe card payments are not supported');
      throw new AppError('We currently do not support Flutterwave or Stripe card payments');
    }
  };

  private stripeCheckoutURL = async (data: checkoutUrlDto) => {
    try {
      const stripe = new Stripe();
      return await stripe.createCheckoutURL(data);
    } catch (error: any) {
      logger.error(`Stripe checkout URL error: ${error.message}`);
      throw new AppError(error.message || 'Could not create Stripe checkout URL');
    }
  };

  private paystackCheckoutURL = async (data: checkoutUrlDto) => {
    try {
      const paystack = new Paystack();
      return await paystack.createCheckoutURL({
        ...data,
        amount: data.amount,
      });
    } catch (error: any) {
      logger.error(`Paystack checkout URL error: ${error.message}`);
      throw new AppError(error.message || 'Could not create Paystack checkout URL');
    }
  };

  private flutterwaveCheckoutURL = async (data: checkoutUrlDto) => {
    const ref = payReference(data.name, data.userRole);
    const input = {
      amount: Number(data.amount) / 100,
      tx_ref: ref,
      currency: data.currency,
      redirect_url: 'https://example.com/success',
      meta: { transactionId: data.transactionId },
      customer: {
        email: data.email,
        name: data.name,
      },
    };

    try {
      const flutterwave = new Flutterwave();
      const flwRes = await flutterwave.createCheckoutURL(input);
      return {
        ref,
        ...flwRes,
      };
    } catch (error: any) {
      logger.error(`Flutterwave checkout URL error: ${error.message}`);
      throw new AppError(error.message || 'Could not create Flutterwave checkout URL');
    }
  };

  public getLiveRate = async (ticketPriceOriginalCurrency: string, guestPaymentCurrency: string, organizerPayoutPreferenceCurrency: string) => {
    const stripe = new Stripe();
    const rates = await stripe.FxRates(ticketPriceOriginalCurrency, guestPaymentCurrency, organizerPayoutPreferenceCurrency)
    return rates
  }
}
