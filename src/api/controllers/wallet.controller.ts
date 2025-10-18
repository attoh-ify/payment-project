import { Request, Response, NextFunction } from "express";
import { AppError } from "@payme/shared-lib/dist";
import { WalletService } from "../../services/WalletService";


// Get or create a wallet for user
export const getOrCreateWallet = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError("Unauthorized", 401));
    }

    const wallet = await WalletService.getOrCreateWallet(req.user.id, req.user.role);
    res.status(200).json({
      ...wallet
    });
    return;
  } catch (error) {
    next(error);
  }
};

// Generate wallet topup checkout URL
export const generateWalletTopUpCheckout = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError("Unauthorized", 401));
    }

    const { amount, currency, payment_gateway } = req.body;
    const response = await WalletService.generateWalletTopUpCheckout(
      amount,
      req.user.email,
      req.user.name,
      req.user.id,
      req.user.role,
      currency,
      payment_gateway
    );
    res.status(201).json({
      ...response
    });
    return;
  } catch (error) {
    next(error);
  }
};