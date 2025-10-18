## Payment Service (`/payment`) -  

**Current Implementation:** (Flutterwave and Paystack, Paypal, Stripe, Crypto

- Virtual Wallet system: (`payment/wallet`)
- NGN transaction ledger (Transaction management (Ledger transaction view) - Multicurrency): (`payment/transactions`)
- Payment gateway: (`payment/top-up`)
- NGN withdrawal / transfer with Paystack: (`payment/transfer`)
- Card tokenization with Paystack: (`payment/card`)
- **Wallet for different roles (Organizer, Speaker, Vendor, Exhibitor, Sponsor)** based on their event participation. (Dependent on user services) (`payment/wallet/`)
- **Stripe integration** (`payment/stripe`)
- **PayPal Integration** (`payment/paypal/`)
- **Regional pricing system** (Multicurrency (NGN, USD) Support) (`payment/multicurrency`)Crypto
- **Web 3 integration** (ETH, SOL, ADA) (`payment/web3/`)
- **Coupon / Discount management**  (`payment/coupon`)
- **Tax configuration** (`payment/tax`)
- Invoice Generation (For Vendors, Exhibitors, Sponsors) (`payment/invoce`)
- Notification Service (Payment Notifications) (`payment/notifications`)
- **Refund handling:**