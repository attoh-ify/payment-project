import { config } from "../../config";
import { AppError } from '../../errors/AppError';
import { checkoutUrlDto } from '../../dtos/transaction.dto';
import { verifyTransactionDTO, verifyTransactionResult } from "../Payment";
import { TRANS_STATUS } from "../../types/dtos";
import { logger } from "../../utils/logger";


export interface StripeDisbursementInput {
  amount: number,
  currency: string,
  destination: string,
  description: string,
  metadata?: object,
}
export class Stripe {
  private reference: string;
  private secretKey = config.payment.stripe.secretkey;
  private stripe: any;

  constructor(reference = '') {
    this.reference = reference;
    this.stripe = require('stripe')(this.secretKey);
  };

  async createCheckoutURL(data: checkoutUrlDto) {
    try {
      const session = await this.stripe.checkout.sessions.create({
        payment_method_types: data.channels || [],
        line_items: [
          {
            price_data: {
              currency: data.currency.toLowerCase(),
              product_data: {
                name: 'Ticket Purchase',
                description: 'Ticket Purchase',
              },
              unit_amount: data.amount,
            },
            quantity: 1,
          },
        ],
        mode: 'payment',
        success_url: 'https://example.com/success',
        cancel_url: 'https://example.com/cancel',
        metadata: { transactionId: data.transactionId },
      });

      return {
        status: true,
        url: session.url
      };
    } catch (error: any) {
      return {
        status: false,
        message: `Error creating checkout eession:, ${error.message}`
      };
    }
  }

  async createPaymentIntent(amount: number, currency: string) {
    try {
      const paymentIntent = await this.stripe.paymentIntents.create({
        amount,
        currency,
        automatic_payment_methods: {
          enabled: true,
        },
      });
      console.log(paymentIntent);
      return paymentIntent;
    } catch (error: any) {
      return `Stripe Error:, ${error.message}`;
    }
  }

  async FxRates(ticketPriceOriginalCurrency: string, guestPaymentCurrency: string, organizerPayoutPreferenceCurrency: string) {
    try {
      let from_currencies = []
      if (guestPaymentCurrency === organizerPayoutPreferenceCurrency) {
        from_currencies = [ticketPriceOriginalCurrency]
      } else {
        from_currencies = [ticketPriceOriginalCurrency, organizerPayoutPreferenceCurrency]
      }
      console.log(ticketPriceOriginalCurrency)
      console.log(guestPaymentCurrency)
      const fxQuote = await this.stripe.fxQuotes.create({
        to_currency: guestPaymentCurrency,
        from_currencies,
        lock_duration: 'none',
      });
      if (fxQuote.rates[organizerPayoutPreferenceCurrency.toLowerCase()]) {
        return [fxQuote.rates[ticketPriceOriginalCurrency.toLowerCase()].exchange_rate, fxQuote.rates[organizerPayoutPreferenceCurrency.toLowerCase()].exchange_rate];
      }
      return [fxQuote.rates[ticketPriceOriginalCurrency.toLowerCase()].exchange_rate];
    } catch (error: any) {
      throw new AppError(`[Stripe] Error fetching FX rates: ${error.message}`);
    }
  }

  async verifyTransaction(data: verifyTransactionDTO): Promise<verifyTransactionResult> {
    try {
      const response = await this.stripe.paymentIntents.retrieve(data.reference);

      if (  // pending
        ['pending', 'ongoing', 'processing', 'queued'].includes(response.status)
      ) {
        return {
          status: TRANS_STATUS.PENDING,
          reason: 'pending',
        };
      }

      if (  // successful
        response.status === 'succeeded' &&
        response.amount === data.expectedAmount &&
        response.currency.toUpperCase() === data.expectedCurrency
      ) {
        return {
          status: TRANS_STATUS.SUCCESS,
          reason: 'successful',
        };
      }

      if (  // amount mismatch
        response.status === 'succeeded' &&
        response.amount !== data.expectedAmount &&
        response.currency.toUpperCase() === data.expectedCurrency
      ) {
        return {
          status: TRANS_STATUS.REVERSED,
          reason: 'amount_mismatch',
        };
      }

      if (  // currency mismatch
        response.status === 'succeeded' &&
        response.amount === data.expectedAmount &&
        response.currency.toUpperCase() !== data.expectedCurrency
      ) {
        return {
          status: TRANS_STATUS.REVERSED,
          reason: 'currency_mismatch',
        };
      }

      // failed
      return {
        status: TRANS_STATUS.FAILED,
        reason: response.message,
      };
    } catch (e: any) {
      throw new Error(`[Stripe] Error verifying transaction: ${e.message}`);
    }
  }

  async transferFunds(data: StripeDisbursementInput) {
    try {
      const transfer = await this.stripe.transfers.create({
        amount: data.amount,
        currency: data.currency,
        destination: data.destination,
        description: data.description,
        metadata: data.metadata || {},
      });

      return transfer;
    } catch (error: any) {
      logger.error(`[Stripe] Error transferring funds: ${error.message}`);
      throw new AppError(`[Stripe] Error transferring funds: ${error.message}`);
    }
  }
}
