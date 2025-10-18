import { Request, Response, NextFunction } from "express";
import { AppError } from "@payme/shared-lib/dist";
import { BeneficiaryService } from "../../services/BeneficiaryService";


// Add a new beneficiary
export const addBeneficiary = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError("Unauthorized", 401));
    }

    const { accountNumber, bankCode, bankName } = req.body;
    const userId = req.user.id;
    const userRole = req.user.role;
    const userEmail = req.user.email;

    const beneficiary = await BeneficiaryService.addBeneficiary(userId, userRole, userEmail, accountNumber, bankCode, bankName)
    res.status(200).json({
      ...beneficiary
    });
    return;
  } catch (error) {
    next(error);
  }
};

// Get paginated list of beneficiaries
export const findAllBeneficiariesPaginated = async (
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

    const beneficiaries = await BeneficiaryService.findAllBeneficiariesPaginated(skipNum, limitNum, query);
    res.status(201).json({
      ...beneficiaries
    });
    return;
  } catch (error) {
    next(error);
  }
};

// Get beneficiary by ID
export const beneficiaryById = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError("Unauthorized", 401));
    }

    const { userId } = req.params;
    const beneficiary = await BeneficiaryService.getBeneficiaryById(userId);
    res.status(201).json({
      ...beneficiary
    });
    return;
  } catch (error) {
    next(error);
  }
};

// Remove beneficiary by ID
export const removeBeneficiary = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError("Unauthorized", 401));
    }

    const { accountNumber, bankCode } = req.body;
    const response = await BeneficiaryService.removeBeneficiary(req.user.id, accountNumber, bankCode);
    res.status(201).json({
      ...response
    });
    return;
  } catch (error) {
    next(error);
  }
};