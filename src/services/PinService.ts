import { AppError } from '../errors/AppError';
import * as bcrypt from 'bcrypt';
import { Pin } from '../models/pin';
import { USER_ROLE } from '../types/dtos';
import { Wallet } from '../models/wallet';
import { PIN_RETRIES, SALT_ROUNDS } from '../constants';
import { response } from '../responses';
import { logger } from '../utils/logger';


export class PinService {
  static async createPin(pin: string, userId: string, userRole: USER_ROLE, walletId: string): Promise<response> {
    try {
      const wallet = await Wallet.findById(walletId);
      if (!wallet) {
        logger.error(`Wallet with ID ${walletId} not found for user ${userId}`);
        throw new AppError('Wallet not found', 404);
      }

      const userPin = await this.getUserPin(userId, walletId);

      if (userPin) {
        logger.warn(`User ${userId} attempted to create a duplicate PIN for wallet ${walletId}`);
        throw new AppError('PIN already exists for this wallet', 400);
      }

      if (!/^\d{4}$/.test(pin)) {
        logger.warn(`User ${userId} provided an invalid PIN format`);
        throw new AppError('PIN must be a 4-digit number', 400);
      }

      const hashedPin = await this.hashPin(pin);

      const data = {
        triesLeft: PIN_RETRIES,
        pin: hashedPin,
        userId,
        userRole,
        walletId,
        isActive: true,
      };
      await Pin.create(data);

      return {
        message: 'Pin was created successfully',
        status: true,
        data: null,
      };
    } catch (err: any) {
      logger.error(`Error creating PIN for user ${userId}: ${err.message}`);
      throw new AppError('Failed to create PIN', err.statusCode || 500);
    }
  }

  static async doesPinMatch(userId: string, walletId: string, pin: string): Promise<response> {
    try {
      const userPin = await this.getUserPin(userId, walletId);

      if (!userPin) {
        logger.warn(`User ${userId} attempted to match a PIN that does not exist for wallet ${walletId}`);
        throw new AppError('User has not created PIN', 400);
      }

      const match = await bcrypt.compare(pin, userPin.pin);
      return {
        message: "Pin matches",
        status: true,
        data: match
      }
    } catch (err: any) {
      logger.error(`Error matching PIN for user ${userId}: ${err.message}`);
      throw new AppError('Failed to match PIN', 500);
    }
  }

  static async updatePin(userId: string, walletId: string, oldPin: string, newPin: string): Promise<response> {
    try {
      const userPin = await this.getUserPin(userId, walletId);

      if (!userPin) {
        logger.warn(`User ${userId} attempted to update a PIN that does not exist for wallet ${walletId}`);
        throw new AppError('User has not created PIN', 400);
      }

      const pinValid = await userPin.comparePin(oldPin);

      if (!pinValid) {
        logger.warn(`User ${userId} provided an invalid old PIN while attempting to update for wallet ${walletId}`);
        throw new AppError('Invalid old PIN', 400);
      }

      if (!/^\d{4}$/.test(newPin)) {
        logger.warn(`User ${userId} provided an invalid new PIN format while attempting to update for wallet ${walletId}`);
        throw new AppError('PIN must be a 4-digit number', 400);
      }

      const hashedPin = await this.hashPin(newPin);

      const data = {
        triesLeft: 6,
        pin: hashedPin,
      };

      await Pin.updateOne({ _id: userPin.id }, data);
      return {
        message: 'Pin updated',
        status: true,
        data: null,
      };
    } catch (err: any) {
      logger.error(`Error updating PIN for user ${userId}: ${err.message}`);
      throw new AppError('Failed to update PIN', 500);
    }
  }

  static async updatePinRetries(userId: string, walletId: string): Promise<response> {
    try {
      const userPin = await this.getUserPin(userId, walletId);

      if (!userPin) {
        logger.warn(`User ${userId} attempted to reset PIN retries for a PIN that does not exist for wallet ${walletId}`);
        throw new AppError('User has not created PIN for this wallet', 400);
      }
      const data = {
        triesLeft: 6,
      };

      const pin = await Pin.findOneAndUpdate({ _id: userPin.id }, data, { new: true });
      return {
        message: 'PIN tries left was reset',
        status: true,
        data: null,
      };
    } catch (err: any) {
      logger.error(`Error resetting PIN retries for user ${userId}: ${err.message}`);
      throw new AppError('Failed to reset PIN retries', 500);
    }
  }

  static async verifyPin(pin: string, userId: string, walletId: string): Promise<response> {
    try {
      const userPin = await this.getUserPin(userId, walletId);

      if (!userPin) {
        logger.warn(`User ${userId} attempted to verify a PIN that does not exist for wallet ${walletId}`);
        throw new AppError('User has not created PIN', 400);
      }

      if (userPin.triesLeft === 0) {
        logger.warn(`User ${userId}'s PIN is locked due to multiple failed attempts for wallet ${walletId}`);
        throw new AppError('PIN is locked due to multiple failed attempts. Please reset your PIN to continue.', 403);
      };

      const filter = { _id: userPin.id };
      const pinValid = await userPin.comparePin(pin);

      if (!pinValid) {
        //pin retrial not enforce
        await Pin.updateOne(filter, {
          triesLeft: userPin.triesLeft - 1,
        });
        logger.warn(`User ${userId} provided an invalid PIN. Tries left: ${userPin.triesLeft - 1} for wallet ${walletId}`);
        throw new AppError('Invalid PIN', 400);
      }

      return {
        message: 'Pin is valid',
        status: true,
        data: null,
      };
    } catch (err: any) {
      logger.error(`Error verifying PIN for user ${userId}: ${err.message}`);
      throw new AppError(err.message || 'Failed to verify PIN', 500);
    }
  }

  private static async getUserPin(userId: string, walletId: string) {
    return await Pin.findOne({ userId, walletId });
  }

  private static async hashPin(pin: string) {
    return await bcrypt.hash(pin, SALT_ROUNDS);
  }
}
