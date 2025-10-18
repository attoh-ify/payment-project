import axios from 'axios';
import { config } from "../../config";
import { checkoutUrlDto } from '../../dtos/transaction.dto';
import { verifyTransactionDTO, verifyTransactionResult } from '../Payment';
import { CURRENCY, TRANS_STATUS } from '../../types/dtos';
import { AppError } from '@payme/shared-lib';


export interface TransferRecipientInput {
  type: string,
  name: string,
  account_number: string,
  bank_code: string,
  currency: CURRENCY,
};

export interface PaystackDisbursementInput {
  source: string,
  reason: string,
  amount: number,
  recipient: string,
};

export class Paystack {
  private reference: string;
  private baseURL = config.payment.paystack.url;
  private secretKey = config.payment.paystack.secretkey;

  constructor(reference = '') {
    this.reference = reference;
  };

  public conn = axios.create({
    baseURL: this.baseURL,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${this.secretKey}`,
    },
  });

  async calculateTransferFees(amount: number) {
    if (amount < 5000) return amount + 10;
    else if (amount < 50000) return amount + 25;
    return amount + 50;
  }

  async getBalance() {
    const trf = await this.conn
      .get('/balance')
      .then(({ data }) => data)
      .catch((e) => {
        return `[Paystack] Error fetching balance: ${e.message}`;
      });

    if (trf.status) {
      return trf.data;
    }
  }

  async verifyBankAccountDetails(accountNumber: string, bank_code: string) {
    const res = await this.conn
      .get(`/bank/resolve?account_number=${accountNumber}&bank_code=${bank_code}`)
      .then(({ data }) => data)
      .catch((e) => {
        return `[Paystack] Error verifying bank account: ${e.message}`;
      });
    if (res) {
      return res;
    }
  }

  async verifyTransaction(data: verifyTransactionDTO): Promise<verifyTransactionResult> {
    try {
      const response = await this.conn
        .get(`/transaction/verify/${this.reference}`)
        .then(({ data }) => data)
        .catch((e) => {
          return `[Paystack] Error verifying transaction: ${e.message}`;
        });
      console.log(response);

      if (  // pending
        ['pending', 'ongoing', 'processing', 'queued'].includes(response.data.status)
      ) {
        return {
          status: TRANS_STATUS.PENDING,
          reason: 'pending',
        };
      }

      if (  // successful
        response.data.status === 'success' &&
        response.data.amount === data.expectedAmount &&
        response.data.currency === data.expectedCurrency
      ) {
        return {
          status: TRANS_STATUS.SUCCESS,
          reason: 'successful',
        };
      }

      if (  // amount mismatch
        response.data.status === 'success' &&
        response.data.amount !== data.expectedAmount &&
        response.data.currency === data.expectedCurrency
      ) {
        return {
          status: TRANS_STATUS.REVERSED,
          reason: 'amount_mismatch',
        };
      }

      if (  // currency mismatch
        response.data.status === 'success' &&
        response.data.amount === data.expectedAmount &&
        response.data.currency !== data.expectedCurrency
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
      throw new Error(`[Paystack] Error verifying transaction: ${e.message}`);
    }
  }

  async refundTransaction(transaction: string, amount?: number) {
    const refund = await this.conn
      .post('/refund', { transaction, ...(amount && { amount }) })
      .then(({ data }) => data)
      .catch((e) => {
        return `[Paystack] Error refunding transaction: ${e.message}`;
      });

    if (refund.status) {
      return refund;
    }
  }

  async getBankList() {
    const banks = await this.conn
      .get('/bank')
      .then(({ data }) => data)
      .catch((e) => {
        return `[Paystack] Error fetching bank list: ${e.message}`;
      });

    if (banks.status) {
      return banks.data;
    }
  }

  async createCheckoutURL(data: checkoutUrlDto) {
    const res = await this.conn
      .post(`/transaction/initialize`, {
        amount: data.amount,
        email: data.email,
        currency: data.currency,
        metadata: { transactionId: data.transactionId }
      })
      .then(({ data }) => data)
      .catch((e) => {
        return {
          status: false,
          message: `Error creating checkout session: ${e.message}`
        };
      });
    if (res.data.authorization_url) {
      return {
        status: true,
        url: res.data.authorization_url
      };
    } else {
      return {
        status: false,
        message: "Bad request. Please check your input data."
      }
    }
  }

  async chargeCard(chargeData: any) {
    const {
      reference,
      email,
      token: authorization_code,
      amount,
      metadata,
    } = chargeData;

    const res = await this.conn
      .post('/transaction/charge_authorization', {
        email,
        amount,
        authorization_code,
        metadata,
        ...(reference && { reference }),
      })
      .then(({ data }) => data)
      .catch((e) => {
        return `[Paystack] Error charging card: ${e.message}`;
      });

    if (res) {
      return res;
    }
  }

  async transferRecipient(data: TransferRecipientInput) {
    const res = await this.conn
      .post(`/transferrecipient`, { ...data })
      .then(({ data }) => data)
      .catch((e) => {
        return `[Paystack] Error creating transfer recipient: ${e.message}`;
      });
    if (res) {
      return res;
    }
  }

  async transferFunds(data: PaystackDisbursementInput) {
    const res = await this.conn
      .post(`/transfer`, { ...data })
      .then(({ data }) => data)
      .catch((e) => {
        throw new AppError(`[Paystack] Error transfering funds: ${e.message}`);
      });
    if (res) {
      return res;
    }
  }
}
