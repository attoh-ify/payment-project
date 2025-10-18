import { Request, Response, NextFunction } from "express";
import { AppError } from "@payme/shared-lib/dist";
import { CouponService } from "../../services/CouponService";


// Create a new coupon
export const createCoupon = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        if (!req.user) {
            return next(new AppError("Unauthorized", 401));
        }

        const {
            code,
            discountType,
            discountValue,
            currency,
            startDate,
            endDate,
            eventId,
            collectionId,
            usageLimit,
            isActive
        } = req.body;
        const userId = req.user.id;

        const coupon = await CouponService.createCoupon(
            userId,
            code,
            discountType,
            discountValue,
            currency,
            startDate,
            endDate,
            eventId,
            collectionId,
            usageLimit,
            isActive
        );
        res.status(200).json({
            ...coupon
        });
        return;
    } catch (error) {
        next(error);
    }
};

// Get paginated list of coupons
export const findAllCouponsPaginated = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        if (!req.user) {
            return next(new AppError("Unauthorized", 401));
        }

        const { skip, limit, eventId, collectionId } = req.body;
        const coupons = await CouponService.findAllCouponsPaginated(skip, limit, eventId, collectionId);
        res.status(201).json({
            ...coupons
        });
        return;
    } catch (error) {
        next(error);
    }
};

// Get coupon by ID
export const couponById = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        if (!req.user) {
            return next(new AppError("Unauthorized", 401));
        }

        const { couponId } = req.body.userId;
        const coupon = await CouponService.couponById(couponId);
        res.status(201).json({
            ...coupon,
        });
        return;
    } catch (error) {
        next(error);
    }
};

// Delete coupon by ID
export const deleteCoupon = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        if (!req.user) {
            return next(new AppError("Unauthorized", 401));
        }

        const { couponId } = req.body;
        const response = await CouponService.deleteCoupon(couponId, req.user.id);
        res.status(201).json({
            ...response,
        });
        return;
    } catch (error) {
        next(error);
    }
};

// Update coupon by ID
export const updateCoupon = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        if (!req.user) {
            return next(new AppError("Unauthorized", 401));
        }

        // dont deactivate

        const { couponId, code, discountValue, usageLimit, startDate, endDate, isActive } = req.body;
        const userId = req.user.id;
        const update = await CouponService.updateCoupon(userId, couponId, code, discountValue, usageLimit, startDate, endDate, isActive);
        res.status(201).json({
            ...update,
        });
        return;
    } catch (error) {
        next(error);
    }
};

// Apply coupon
export const applyCoupon = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        if (!req.user) {
            return next(new AppError("Unauthorized", 401));
        }

        const { quantity, originalPrice, eventId, collectionId, couponCode } = req.body;
        const response = await CouponService.applyCoupon(quantity, originalPrice, eventId, collectionId, couponCode);
        res.status(201).json({
            ...response,
        });
        return;
    } catch (error) {
        next(error);
    }
};

// Deactive coupon
export const deactivateCoupon = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        if (!req.user) {
            return next(new AppError("Unauthorized", 401));
        }

        const { code } = req.body;
        const response = await CouponService.deactivateCoupon(code, req.user.id);
        res.status(201).json({
            ...response,
        });
        return;
    } catch (error) {
        next(error);
    }
};

// Get organizers coupons statistics
export const couponsStat = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        if (!req.user) {
            return next(new AppError("Unauthorized", 401));
        }

        const response = await CouponService.couponsStat();
        res.status(201).json({
            ...response,
        });
        return;
    } catch (error) {
        next(error);
    }
};

// Coupon usage
export const couponUsage = async (
    req: Request,
    res: Response,
    next: NextFunction
) => {
    try {
        if (!req.user) {
            return next(new AppError("Unauthorized", 401));
        }

        const { couponId, transactionId } = req.body;
        const userId = req.user.id;
        const response = await CouponService.couponUsage(couponId, transactionId, userId);
        res.status(201).json({
            ...response,
        });
        return;
    } catch (error) {
        next(error);
    }
};