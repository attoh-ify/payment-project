import { MAX_LIMIT, MAX_SKIP } from '../constants';
import { ResolveBankDetails } from './TransactionService';
import { AppError } from '../errors/AppError';
import { Beneficiary, BeneficiaryShape, IBeneficiary } from '../models/beneficiary';
import { paginatedResponse, response } from '../responses';
import { USER_ROLE } from '../types/dtos';
import { logger } from '../utils/logger';
import { Payment } from './Payment';


function formatBeneficiary(
  doc: IBeneficiary | null | undefined
): ({ id: string } & BeneficiaryShape) | null {
  if (!doc) return null;
  return {
    id: doc._id.toString(),
    accountNumber: doc.accountNumber,
    accountName: doc.accountName,
    bankCode: doc.bankCode,
    bankName: doc.bankName,
    userId: doc.userId,
    userRole: doc.userRole,
    userEmail: doc.userEmail,
    isActive: doc.isActive,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export class BeneficiaryService {
  static async addBeneficiary(userId: string, userRole: USER_ROLE, userEmail: string, accountNumber: string, bankCode: string, bankName: string): Promise<response> {
    try {
      const beneficiaryExists = await Beneficiary.findOne({
        userId,
        accountNumber: accountNumber,
        bankCode: bankCode,
      }).lean();

      if (beneficiaryExists) {
        logger.info(`Beneficiary already added for user ${userId}`);
        throw new AppError('Beneficiary already added', 400);
      };

      const input: ResolveBankDetails = {
        accountNumber: accountNumber,
        bankCode: bankCode,
      };

      const payment = new Payment();
      const beneficiary = await payment.resolveBankAccount(input);

      if (!beneficiary.status) {
        logger.error(`Unable to resolve bank details for account number ${accountNumber} and bank code ${bankCode}`);
        throw new AppError('Unable to resolve bank details. Please check and try again.', 400);
      }

      const data = {
        accountNumber: accountNumber,
        accountName: beneficiary.data.account_name,
        bankCode: bankCode,
        bankName: bankName,
        userId,
        userRole,
        userEmail,
        isActive: true,
      };

      const newValue = await Beneficiary.create(data);

      return {
        message: 'A new beneficiary was added',
        status: true,
        data: newValue,
      };
    } catch (err: any) {
      logger.error(`Error adding beneficiary for user ${userId}: ${err.message}`);
      throw new AppError('An error occurred while adding a beneficiary', 500);
    }
  }

  static async findAllBeneficiariesPaginated(skip = 0, limit = 10, query = {}): Promise<paginatedResponse> {
    try {
      const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), MAX_LIMIT);
      const safeSkip = Math.min(Math.max(Number(skip) || 0, 0), MAX_SKIP);

      const beneficiaries = await Beneficiary.find(query)
        .sort({ _id: -1 })
        .skip(safeSkip)
        .limit(safeLimit)
        .lean();
      const formatted = beneficiaries.map(formatBeneficiary);
      const total = await Beneficiary.countDocuments(query);

      return {
        message: 'Users beneficiary list',
        status: true,
        data: {
          total,
          limit,
          skip,
          items: formatted,
        },
      };
    } catch (err: any) {
      logger.error(`Error fetching beneficiaries: ${err.message}`);
      throw new AppError('An error occurred while fetching beneficiaries', 500);
    }
  }

  static async getBeneficiaryById(beneficiaryId: string): Promise<response> {
    try {
      const beneficiary = await Beneficiary.findById(beneficiaryId).lean();

      if (!beneficiary) {
        logger.info(`Beneficiary with ID ${beneficiaryId} not found`);
        throw new AppError('Beneficiary not found', 404);
      }

      return {
        message: 'Beneficiary details retrieved successfully',
        status: true,
        data: formatBeneficiary(beneficiary),
      };
    } catch (err: any) {
      logger.error(`Error retrieving beneficiary with ID ${beneficiaryId}: ${err.message}`);
      throw new AppError('An error occurred while retrieving beneficiary details', 500);
    }
  }

  static async removeBeneficiary(userId: string, accountNumber: string, bankCode: string): Promise<response> {
    try {
      const beneficiary = await Beneficiary.findOne({ userId, accountNumber, bankCode }).lean();

      if (!beneficiary) {
        logger.info(`Beneficiary with account number ${accountNumber} and bank code ${bankCode} not found for user ${userId}`);
        throw new AppError('Beneficiary not found', 404);
      }

      await Beneficiary.updateOne({ userId, accountNumber, bankCode }, { isActive: false });

      return {
        message: 'Beneficiary removed successfully',
        status: true,
        data: formatBeneficiary(beneficiary),
      };
    } catch (err: any) {
      logger.error(`Error removing beneficiary for user ${userId}: ${err.message}`);
      throw new AppError('An error occurred while removing beneficiary', 500);
    }
  }
}
