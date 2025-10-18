import { Request, Response, NextFunction } from "express";
import { AppError } from "@payme/shared-lib/dist";
import { PinService } from "../../services/PinService";


// Create a PIN for users Card
export const createPin = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError("Unauthorized", 401));
    }

    const { pin, walletId } = req.body;
    const response = await PinService.createPin(pin, req.user.id, req.user.role, walletId)
    res.status(200).json({
      ...response
    });
    return;
  } catch (error) {
    next(error);
  }
};

// Update user's PIN
export const updatePin = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError("Unauthorized", 401));
    }

    const { walletId, oldPin, newPin } = req.body;
    const userId = req.user.id;
    const updatePin = await PinService.updatePin(userId, walletId, oldPin, newPin);
    res.status(201).json({
      ...updatePin,
    });
    return;
  } catch (error) {
    next(error);
  }
};

// Update user's PIN retries
export const updatePinRetries = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError("Unauthorized", 401));
    }

    const { walletId } = req.body;
    const response = await PinService.updatePinRetries(req.user.id, walletId);
    res.status(201).json({
      ...response,
    });
    return;
  } catch (error) {
    next(error);
  }
};

// Verify users PIN
export const verifyPin = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError("Unauthorized", 401));
    }

    const { pin, walletId } = req.body;
    const verify = await PinService.verifyPin(pin, req.user.id, walletId);
    res.status(201).json({
      ...verify,
    });
    return;
  } catch (error) {
    next(error);
  }
};