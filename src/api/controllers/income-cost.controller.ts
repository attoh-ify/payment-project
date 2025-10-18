import { Request, Response, NextFunction } from "express";
import { AppError } from "@payme/shared-lib/dist";
import { IncomeCostService } from "../../services/IncomeCostService";


// Get paginated list of Income and costs
export const findAllIncomeCostPaginated = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError("Unauthorized", 401));
    }

    const { skip, limit } = req.body;
    const incomeCosts = await IncomeCostService.findAllIncomeCostPaginated(skip, limit);
    res.status(201).json({
      ...incomeCosts,
    });
    return;
  } catch (error) {
    next(error);
  }
};