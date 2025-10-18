import { Request, Response, NextFunction } from "express";
import { AppError } from "@payme/shared-lib/dist";
import { CardService } from "../../services/CardService";


// Add a new card
export const addCard = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError("Unauthorized", 401));
    }

    const { name, bank, email, token, country, cardType,
      lastFour, authModel, signature, expiryYear, platform,
      expiryMonth, reference, isDefault, isActive
    } = req.body;
    const card = await CardService.addCard(
      req.user.id,
      req.user.role,
      name,
      bank,
      email,
      token,
      country,
      cardType,
      lastFour,
      authModel,
      signature,
      expiryYear,
      platform,
      expiryMonth,
      reference,
      isDefault,
      isActive
    );
    res.status(201).json({
      ...card,
    });
    return;
  } catch (error) {
    next(error);
  }
};

// Get paginated list of cards
export const findAllCardsPaginated = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError("Unauthorized", 401));
    }

    const { skip, limit, query } = req.query;

    const skipNum = Number(skip);
    const limitNum = Number(limit);

    const cards = await CardService.findAllCardsPaginated(skipNum, limitNum, query);
    res.status(201).json({
      ...cards,
    });
    return;
  } catch (error) {
    next(error);
  }
};

// Pay with card
export const payWithCard = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError("Unauthorized", 401));
    }

    const { recipientName, recipientId, recipientEmail,
      recipientRole, transactionType, cardId, amount, settlementCurrency } = req.body;
    const userId = req.user.id;
    const userRole = req.user.role;
    const response = await CardService.payWithCard(
      userId,
      userRole,
      recipientName,
      recipientId,
      recipientEmail,
      recipientRole,
      transactionType,
      cardId,
      amount,
      settlementCurrency
    );
    res.status(201).json({
      ...response,
    });
    return;
  } catch (error) {
    next(error);
  }
};

// Get card by ID
export const cardById = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError("Unauthorized", 401));
    }

    const { cardId } = req.body.userId;
    const card = await CardService.cardById(cardId);
    res.status(201).json({
      ...card,
    });
    return;
  } catch (error) {
    next(error);
  }
};

// Remove card by ID
export const removeCard = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError("Unauthorized", 401));
    }

    const { cardId } = req.body;
    const response = await CardService.removeCard(cardId, req.user.id);
    res.status(201).json({
      ...response,
    });
    return;
  } catch (error) {
    next(error);
  }
};

// Checkout URL for adding card
export const addCardCheckout = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError("Unauthorized", 401));
    }

    const response = await CardService.addCardCheckout(
      req.user.id,
      req.user.role,
      req.user.name,
      req.user.email
    );
    res.status(201).json({
      ...response
    });
    return;
  } catch (error) {
    next(error);
  }
};