import { USER_ROLE, TRANS_STATUS, CURRENCY, PAYMENT_GATEWAY, PAYMENT_METHOD, TRANS_TYPE } from '../types/dtos';


export interface TransactionDto {
  // amount
  amount: number;
  currency: CURRENCY;
  gateway_fee?: number;
  settlementCurrency: CURRENCY;

  // sender information
  senderName?: string;
  senderId?: string;
  senderEmail?: string;
  senderRole?: USER_ROLE;
  senderWalletId?: string;
  senderBalance?: number;
  // device information
  senderDevice?: {
    Type?: string;
    deviceId?: string;
    ipAddress?: string;
    location?: string;
  };

  // recipient information
  recipientName: string;
  recipientId: string;
  recipientEmail: string;
  recipientRole: USER_ROLE;
  recipientWalletId?: string;
  recipientBalance?: number;

  // transaction information
  settlementDate?: Date;
  settlementStatus: TRANS_STATUS;
  description: string;
  reference?: string;
  payment_gateway: PAYMENT_GATEWAY;
  payment_method?: PAYMENT_METHOD;
  transactionType: TRANS_TYPE;
  failureReason?: string;
  conversionRateUsed?: number;

  // security information
  isSuspicious?: boolean;

  // metadata
  metadata?: {
    checkouturl?: string;
    ticketPaymentId?: string;
    couponUsage?: {
      quantity: number,
      code: string,
    },
    [key: string]: any;
  };
}

export interface UpdateTransactionDto {
  // amount
  settlementAmount?: number;

  // sender information
  senderId?: string;
  senderRole?: USER_ROLE;
  senderWalletId?: string;
  senderBalance?: number;
  // device information
  senderDevice?: {
    Type?: string;
    deviceId?: string;
    ipAddress?: string;
    location?: string;
  };

  // recipient information
  recipientWalletId?: string;
  recipientBalance?: number;

  // transaction information
  settlementDate?: Date;
  settlementStatus?: TRANS_STATUS;
  reference?: string;
  payment_method?: PAYMENT_METHOD;
  failureReason?: string;
  conversionRateUsed?: number;

  // security information
  isSuspicious?: boolean;

  // metadata
  metadata?: {
    checkouturl?: string;
    ticketPaymentId?: string;
    couponUsage?: {
      quantity: number,
      code: string,
    };
    [key: string]: any;
  };
}

export interface DebitUserWallet {
  transactionId: string;
  senderId: string;
  senderRole: USER_ROLE;
};

export interface CreditUserWallet {
  transactionId: string;
  recipientId: string;
  recipientRole: USER_ROLE;
  settlementAmount: number;
};

export interface checkoutUrlDto {
  amount: number;
  channels?: [string];
  email: string;
  name: string;
  userRole: USER_ROLE;
  currency: CURRENCY;
  transactionId: string;
}

export interface checkoutUrlMetadata {
  transactionType: TRANS_TYPE;
  totalPayable: number;
  userId: string;
  userRole: USER_ROLE;
  name: string;
  email: string;
  transactionId: string;
  currency: CURRENCY;

  // ticket payment
  ticketPaymentId?: string;
  organizerId?: string;

  // add card
  addCard?: boolean;
}

export interface createWithdrawalDto {
  amount: number;
  reason?: string;
  targetBankAccount: {
    accountName: string | null;
    accountNumber: string | null;
    bankName: string | null;
    bankCode: string | null;
    stripeAccountId: string | null
  };
  currency: CURRENCY;
  status: string;
  payment_gateway: PAYMENT_GATEWAY;
  transferCode: string;
  reference: string;
  userId: String;
  userRole: USER_ROLE;
  walletId: string;
}
