import axios from 'axios';
const FlutterwaveSDK = require('flutterwave-node-v3');
import { config } from "../../config";
import { verifyTransactionDTO, verifyTransactionResult } from '../Payment';
import { TRANS_STATUS } from '../../types/dtos';



export class Flutterwave {
  private reference: string;
  private baseURL = config.payment.flutterwave.url;
  private secretKey = config.payment.flutterwave.secretkey;

  constructor(reference = '') {
    this.reference = reference;
  }

  public conn = axios.create({
    baseURL: this.baseURL,
    headers: {
      common: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.secretKey}`,
      },
    },
  });

  async createCheckoutURL(input: any) {
    const res = await this.conn
      .post(`v3/payments`, { ...input })
      .then(({ data }) => data)
      .catch((e) => {
        return {
          status: false,
          message: `Error creating checkout session: ${e.message}`
        };
      });
    if (res) {
      return {
        status: true,
        url: res.data.link
      };
    }
  }

  async verifyTransaction(data: verifyTransactionDTO): Promise<verifyTransactionResult> {
    console.log(data);
    const flw = new FlutterwaveSDK(
      config.payment.flutterwave.publickey,
      config.payment.flutterwave.secretkey,
    );

    try {
      const response: any = await flw.Transaction.verify({ id: Number(data.reference) });

      console.log("Response:", response);
      if (  // pending
        ['pending', 'ongoing', 'processing', 'queued'].includes(response.data.status)
      ) {
        return {
          status: TRANS_STATUS.PENDING,
          reason: 'pending',
        };
      }

      if (  // successful
        response.data.status === 'successful' &&
        response.data.amount === data.expectedAmount &&
        response.data.currency === data.expectedCurrency
      ) {
        return {
          status: TRANS_STATUS.SUCCESS,
          reason: 'successful',
        };
      }

      if (  // amount mismatch
        response.data.status === 'successful' &&
        response.data.amount !== data.expectedAmount &&
        response.data.currency === data.expectedCurrency
      ) {
        return {
          status: TRANS_STATUS.REVERSED,
          reason: 'amount_mismatch',
        };
      }

      if (  // currency mismatch
        response.data.status === 'successful' &&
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
      throw new Error(`[Flutterwave] Error verifying transaction: ${e.message}`);
    }
  }
}
