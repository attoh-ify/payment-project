import { Request, Response, NextFunction } from "express";
import { AppError } from "@payme/shared-lib/dist";
import { TransactionService } from "../../services/TransactionService";
import { config } from "../../config";
import { ResolveBankDetails } from "../../services/TransactionService";


// Generate Flutterwave SDK payment reference for user
export const generateFlutterwaveSDKRef = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError("Unauthorized", 401));
    }

    const { transactionId } = req.body;
    const response = await TransactionService.generateFlutterwaveSDKRef(req.user.id, transactionId);
    res.status(201).json({
      ...response
    });
    return;
  } catch (error) {
    next(error);
  }
};

// Disbursement handler
export const disbursement = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError("Unauthorized", 401));
    }

    const {
      reason,
      amount,
      currency,
      beneficiaryId,
      userPin
    } = req.body;
    const response = await TransactionService.disbursement(req.user.id, req.user.role, req.user.name, req.user.email, reason, amount, currency, beneficiaryId, userPin);
    res.status(201).json({
      ...response
    });
    return;
  } catch (error) {
    next(error);
  }
};

// Admin disbursement handler
export const adminDisbursement = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (req.headers['payme-x'] !== config.payme.admin_access_key) {
      throw new AppError('Invalid admin access key', 403);
    }

    const {
      userId,
      userRole,
      userName,
      reason,
      amount,
      currency,
      accountNumber,
      accountName,
      bankCode,
      stripeAccountId
    } = req.body;
    const response = await TransactionService.adminDisbursement(
      userId,
      userRole,
      userName,
      reason,
      amount,
      currency,
      accountNumber,
      accountName,
      bankCode,
      stripeAccountId
    );
    res.status(201).json({
      ...response
    });
    return;
  } catch (error) {
    next(error);
  }
};

// Get paginated list of transactions
export const findAllTransactionsPaginated = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError("Unauthorized", 401));
    }

    const { skip, limit, type } = req.query;

    const skipNum = Number(skip);
    const limitNum = Number(limit);

    const query: any = {
      userId: req.user.id,
      userRole: req.user.role,
      type
    };

    const result = await TransactionService.findAllTransactionsPaginated(skipNum, limitNum, query);

    res.status(201).json({
      ...result
    });
    return;
  } catch (error) {
    next(error);
  }
};

// Resolve bank account details
export const resolveBankAccount = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError("Unauthorized", 401));
    }

    const dto: ResolveBankDetails = req.body;
    const response = await TransactionService.resolveBankAccount(dto);
    res.status(201).json({
      ...response
    });
    return;
  } catch (error) {
    next(error);
  }
};

// Get list of banks
export const getBankList = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const response = await TransactionService.getBankList();
    res.status(201).json({
      ...response
    });
    return;
  } catch (error) {
    next(error);
  }
};