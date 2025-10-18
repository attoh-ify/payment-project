import { AppError } from '../errors/AppError';
import { Transaction } from '../models/transaction';
import { CURRENCY, PAYMENT_GATEWAY, TRANS_STATUS, TRANS_TYPE, USER_ROLE } from '../types/dtos';


export function validatePaymentGatewayChoice(payment_gateway: PAYMENT_GATEWAY, currency: CURRENCY) {
  if (payment_gateway === undefined) {
    throw new AppError("Payment gateway is undefined")
  };

  if (payment_gateway === PAYMENT_GATEWAY.STRIPE && currency === CURRENCY.NGN) {
    throw new AppError("We currently use STRIPE to support only USD transactions")
  };

  if (payment_gateway in [PAYMENT_GATEWAY.PAYSTACK, PAYMENT_GATEWAY.FLUTTERWAVE] && currency === CURRENCY.USD) {
    throw new AppError("We currently use PAYSTACK and FLUTTERWAVE to support only NGN transactions")
  };

  return;
};

export const validatePaymentRequest = async (senderId: string, senderRole: USER_ROLE, amount: number, currency: CURRENCY, transactionType: TRANS_TYPE) => {
  try {
    const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000);

    const requests = await Transaction.find({
      senderId,
      senderRole,
      amount,
      currency,
      transactionType,
      createdAt: { $gt: twoMinutesAgo }
    });

    if (requests.length === 0) {
      return;
    }

    for (const request of requests) {
      if ([TRANS_STATUS.SUCCESS, TRANS_STATUS.CANCELLED, TRANS_STATUS.FAILED].includes(request.settlementStatus)) {
        return;
      };
      if (request.settlementStatus === TRANS_STATUS.PENDING) {
        throw new AppError(`Avoid duplicate transactions. Checkouturl: ${request.metadata?.checkouturl}`);
      };
    }

    return;
  } catch (err: any) {
    console.log("Error: ", err.message)
    throw new AppError('An error eccoured while trying to validate payment request');
  }
}