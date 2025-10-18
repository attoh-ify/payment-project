import { Request, Response, NextFunction } from "express";
import { AppError } from "@payme/shared-lib/dist";
import { TicketPaymentService } from "../../services/TicketPaymentService";


// Initiate ticket payment
export const initiateTicketPayment = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError("Unauthorized", 401));
    }

    const {
      guestId,
      geustEmail,
      eventId,
      organizerId,
      ticketDetails: {
        ticketTypeId,
        quantity,
        unitPrice,
        couponCode,
      },
      paymentMethodDetails: {
        payment_gateway,
        cardToken,
        currency,
      },
      isGroupPurchase,
      successCallbackUrl,
      failureCallbackUrl,
      returnWalletPaymentLink,
      groupMembersEmails,
      registrationIds,
    } = req.body;
    const response = await TicketPaymentService.initiateTicketPayment(
      req.user.name,
      guestId,
      geustEmail,
      eventId,
      organizerId,
      {
        ticketTypeId,
        quantity,
        unitPrice,
        couponCode,
      },
      {
        payment_gateway,
        cardToken,
        currency,
      },
      isGroupPurchase,
      successCallbackUrl,
      failureCallbackUrl,
      returnWalletPaymentLink,
      groupMembersEmails,
      registrationIds
    );
    res.status(200).json({
      ...response
    });
    return;
  } catch (error) {
    next(error);
  }
};

// Store event ticket price
export const storeTicketPrice = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return next(new AppError("Unauthorized", 401));
    }

    const { ticketId, price, baseCurrency } = req.body;
    const response = await TicketPaymentService.storeTicketPrice(ticketId, price, baseCurrency);
    res.status(201).json({
      ...response,
    });
    return;
  } catch (error) {
    next(error);
  }
};