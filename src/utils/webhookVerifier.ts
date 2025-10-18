import { Request, Response, NextFunction } from "express";
import { AppError } from "@payme/shared-lib/dist";
import { config } from "../config";
import { sha512 } from 'js-sha512';
// import {createHmac} from 'node:crypto'


// Paystack webhook verifier
export const paystackWebhookVerifier = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const secret = config.payment.paystack.secretkey;
        const computedHash = sha512.hmac(secret, JSON.stringify(req.body));
        const receivedHash = req.headers['x-paystack-signature']

        if (computedHash !== receivedHash) {
            console.warn('⚠️ Paystack hash mismatch');
            res.sendStatus(401);
            return;
        };

        req.paystackEvent = req.body;

        next();
    } catch (error) {
        next(error);
    }
};

// Flutterwave webhook verifier
export const flutterwaveWebhookVerifier = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const expectedHash = config.payment.flutterwave.hash;
        const receivedHash = req.headers['verif-hash'];

        if (expectedHash === receivedHash) {
        } else {
            console.warn('⚠️ Flutterwave hash did not match');
            res.sendStatus(401);
            return;
        };

        req.flutterwaveEvent = req.body;

        next();
    } catch (error) {
        next(error);
    }
};

// Stripe webhook verifier
export const stripeWebhookVerifier = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        const stripeSecretKey = config.payment.stripe.secretkey;
        const webhookSecret = config.payment.stripe.webhookSecret;

        const stripe = require('stripe')(stripeSecretKey);
        const signature = req.headers['stripe-signature'];

        if (!signature || !req.rawBody) {
            return next(new AppError("Missing Stripe signature or raw body", 400));
        }

        try {
            const event = stripe.webhooks.constructEvent(
                req.rawBody,
                signature,
                webhookSecret
            );

            req.stripeEvent = event;

            next();
        } catch (err: any) {
            console.warn(`⚠️ Webhook signature verification failed: ${err.message}`);
            res.sendStatus(401);
            return;
        }
    } catch (error) {
        next(error);
    }
};
