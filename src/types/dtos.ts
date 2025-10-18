export enum USER_ROLE {
    ORGANIZER = 'ORGANIZER',
    GUEST = 'GUEST',
    PLATFORM = 'PLATFORM',
    SPEAKER = 'SPEAKER',
    VENDOR = 'VENDOR',
    EXHIBITOR = 'EXHIBITOR',
    SPONSOR = 'SPONSOR'
}

export enum PAYMENT_METHOD {
    CARD = 'CARD',
    BANK_TRANSFER = 'BANK_TRANSFER',
    USSD = 'USSD',
    WALLET = 'WALLET',
}

export enum REFUND_STATUS {
    PENDING = 'PENDING',
    COMPLETED = 'COMPLETED',
    FAILED = 'FAILED',
    REVERSED = 'REVERSED'
}

export enum PAYMENT_GATEWAY {
    PAYSTACK = 'PAYSTACK',
    FLUTTERWAVE = 'FLUTTERWAVE',
    STRIPE = 'STRIPE',
    PAYPAL = 'PAYPAL',
    CRYPTO_GATEWAY = 'CRYPTO_GATEWAY',
    WALLET = 'WALLET'
}

export enum TYPE {
    DEBIT = "DEBIT",
    CREDIT = "CREDIT"
}

export enum CURRENCY {
    NGN = 'NGN',
    USD = 'USD',
}

export enum WALLET_STATUS {
    ACTIVE = 'ACTIVE',
    INACTIVE = 'INACTIVE',
    FROZEN = 'FROZEN',
}

export enum USER_STATUS {
    active = "active",
    inactive = "inactive",
    suspended = "suspended"
}

export enum LEDGER_STATUS {
    PENDING = 'PENDING',
    COMPLETED = 'COMPLETED',
    FAILED = 'FAILED',
    REVERSED = 'REVERSED'
}

export enum TICKET_STATUS {
    PENDING = 'PENDING',
    COMPLETED = 'COMPLETED',
    FAILED = 'FAILED',
    REFUNDED = 'REFUNDED'
}

export enum COUPON_TYPE {
    percentage = 'percentage',
    fixed = 'fixed',
    buy_x_get_y = 'buy_x_get_y',
    tiered = 'tiered'
}

export enum USER_GROUPS {
    new = 'new',
    regular = 'regular',
    vip = 'vip',
    early_bird = 'early_bird'
}

export enum DISCOUNT_TYPE {
    PERCENTAGE = 'PERCENTAGE',
    AMOUNT = 'AMOUNT'
}

export enum TIERED_DISCOUNT_TYPE {
    percentage = 'percentage',
    fixed = 'fixed'
}

export enum ACTION_TYPE {
    sms = 'sms',
    fine = 'fine',
    other = 'other',
    email = 'email',
    vendorPayout = 'vendor-payout',
    doctorPayout = 'doctor-payout',
}

export enum TRANS_TYPE {
    TICKET_PURCHASE = 'TICKET_PURCHASE',
    WALLET_TOPUP = 'WALLET_TOPUP',
    WALLET_WITHDRAWAL = 'WALLET_WITHDRAWAL',
    PLATFORM_FEE = 'PLATFORM_FEE',
    PAYOUT = 'PAYOUT',
    REFUND_IN = 'REFUND_IN',
    REFUND_OUT = 'REFUND_OUT',
    CHARGEBACK = 'CHARGEBACK',
    GROUP_PAYMENT = 'GROUP_PAYMENT',
    TAX_DEBIT = 'TAX_DEBIT',
    COUPON_CREDIT = 'COUPON_CREDIT',
    CARD_TOKENIZATION = 'CARD_TOKENIZATION',
    ADMIN_DEBIT = 'ADMIN_DEBIT',
    ADMIN_CREDIT = 'ADMIN_CREDIT',
}

export enum TRANS_STATUS {
    SUCCESS = 'SUCCESS',
    FAILED = 'FAILED',
    PENDING = 'PENDING',
    REVERSED = 'REVERSED',
    CANCELLED = 'CANCELLED'
}
