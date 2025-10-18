import { Router, Application, Request, Response } from "express";
import { config } from "../../config";
import beneficiaryRoutes from "./beneficiary.route";
import cardRoutes from "./card.route";
import incomecostRoutes from "./income-cost.route";
import pinRoutes from "./pin.route";
import transactionRoutes from "./transaction.route";
import walletRoutes from "./wallet.route";
import couponRoutes from "./coupon.route";
import ticketPaymentRoutes from "./ticketPayment.route";
import paymentGatewayRoutes from "./paymentGateway.route";
import webhookRoutes from "./webhook.route";

export const setupRoutes = (app: Application): void => {
  // Health check endpoint
  app.get("/health", (req: Request, res: Response) => {
    res.status(200).json({
      status: "ok",
      service: config.serviceName,
      environment: config.env,
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      timestamp: new Date().toISOString(),
      version: '1.0.0'
    });
  });

  // API documentation route
  app.get("/", (req: Request, res: Response) => {
    res.redirect("/api-docs");
  });

  // Group versioned routes
  const apiV1Router = Router();

  apiV1Router.use("/wallet", walletRoutes);
  apiV1Router.use("/transaction", transactionRoutes);
  apiV1Router.use("/pin", pinRoutes);
  apiV1Router.use("/income-cost", incomecostRoutes);
  apiV1Router.use("/card", cardRoutes);
  apiV1Router.use("/beneficiary", beneficiaryRoutes);
  apiV1Router.use("/coupons", couponRoutes);
  apiV1Router.use("/ticketPayment", ticketPaymentRoutes);
  apiV1Router.use("/paymentGateway", paymentGatewayRoutes);
  apiV1Router.use("/webhook", webhookRoutes);

  app.use("/api/v1/payment/", apiV1Router);
};
