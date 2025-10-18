import { Request, Response, NextFunction } from "express";
import { AppError } from "@payme/shared-lib/dist";
import { PaymentGatewayService } from "../../services/PaymentGatewayService";
import { config } from "../../config";


// Get paginated list of Payment Gateways
export const findAllPaymentGatewaysPaginated = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (req.headers['payme-x'] !== config.payme.admin_access_key) {
      throw new AppError('Invalid admin access key', 403);
    }

    const { skip, limit, query } = req.query;

    const skipNum = Number(skip);
    const limitNum = Number(limit);

    const paymentGateways = await PaymentGatewayService.findAllPaymentGatewaysPaginated(skipNum, limitNum, query);
    res.status(201).json({
      ...paymentGateways
    });
    return;
  } catch (error) {
    next(error);
  }
};

// Add a new Payment Gateway
export const addPaymentGateway = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (req.headers['payme-x'] !== config.payme.admin_access_key) {
      throw new AppError('Invalid admin access key', 403);
    }

    const {
      name,
      credentials: {
        publicKey,
        secretKey,
        webhookSecret,
      },
      feeStructure: {
        percentage,
        fixed,
        cap,
      },
      url,
      defaultForCurrency
    } = req.body;
    const paymentGateway = await PaymentGatewayService.addPaymentGateway(
      name,
      {
        publicKey,
        secretKey,
        webhookSecret,
      },
      {
        percentage,
        fixed,
        cap,
      },
      url,
      defaultForCurrency
    );
    res.status(201).json({
      ...paymentGateway
    });
    return;
  } catch (error) {
    next(error);
  }
};

// Update Gateway
export const updatePaymentGateway = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (req.headers['payme-x'] !== config.payme.admin_access_key) {
      throw new AppError('Invalid admin access key', 403);
    }

    const {
      paymentGatewayId,
      url,
      credentials: {
        publicKey,
        secretKey,
        webhookSecret,
      },
      defaultForCurrency,
      feeStructure: {
        percentage,
        fixed,
        cap,
      }
    } = req.body;
    const paymentGateway = await PaymentGatewayService.updatePaymentGateway(
      paymentGatewayId,
      url,
      {
        publicKey,
        secretKey,
        webhookSecret,
      },
      defaultForCurrency,
      {
        percentage,
        fixed,
        cap,
      }
    )
    res.status(200).json({
      ...paymentGateway
    });
    return;
  } catch (error) {
    next(error);
  }
};

// Remove Gateway
export const removePaymentGateway = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    // if (req.headers['payme-x'] !== config.payme.admin_access_key) {
    //   throw new AppError('Invalid admin access key', 403);
    // }

    const paymentGatewayId = req.body.paymentGatewayId;
    const paymentGateway = await PaymentGatewayService.removePaymentGateway(paymentGatewayId)
    res.status(200).json({
      ...paymentGateway
    });
    return;
  } catch (error) {
    next(error);
  }
};