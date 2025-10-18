import { IIncomeAndCost, IncomeAndCost } from '../models/incomeAndCost';
import { ACTION_TYPE, TYPE, USER_ROLE } from '../types/dtos';
import { MAX_LIMIT, MAX_SKIP } from '../constants';
// Responses
import { paginatedResponse, response } from '../responses';


interface incomeandcost {
  id: string;
  amount: number;
  description: string;
  actionType: ACTION_TYPE;
  type: TYPE;
  user: object;
  metadata: object;
  createdAt?: Date;
  updatedAt?: Date;
}

function formatIncomeAndCost(doc: IIncomeAndCost | null | undefined): incomeandcost | null {
  if (!doc) return null;
  return {
    id: doc._id.toString(),
    amount: doc.amount,
    description: doc.description,
    actionType: doc.actionType,
    type: doc.type,
    user: doc.user,
    metadata: doc.metadata ?? {},
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export class IncomeCostService {
  static async createIncomeCost(
    userId: string,
    userRole: USER_ROLE,
    name: string,
    amount: number,
    type: TYPE,
    actionType: ACTION_TYPE,
    description: string
  ): Promise<response> {
    try {
      const data = {
        amount,
        userId,
        description,
        userRole,
        actionType,
        type,
        user: {
          name,
        },
        meta: {},
      };

      const result = await IncomeAndCost.create(data);

      return {
        message: 'Income or cost recorded successfully',
        status: true,
        data: formatIncomeAndCost(result),
      };
    } catch (err: any) {
      return {
        message: 'Failed to create income or cost',
        status: false,
        data: null
      };
    }
  }

  static async findAllIncomeCostPaginated(skip = 0, limit = 10): Promise<paginatedResponse> {
    try {
      const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), MAX_LIMIT);
      const safeSkip = Math.min(Math.max(Number(skip) || 0, 0), MAX_SKIP);

      const results = await IncomeAndCost
        .find()
        .sort({ _id: -1 })
        .skip(safeLimit)
        .limit(safeSkip);
      const formatted = results.map(formatIncomeAndCost);
      const total = await IncomeAndCost.countDocuments();

      return {
        message: 'Income and cost list',
        status: true,
        data: {
          total,
          limit,
          skip,
          items: formatted,
        },
      };
    } catch (error) {
      return {
        message: 'Failed to fetch Income and Costs',
        status: false,
        data: {
          total: 0,
          limit,
          skip,
          items: [],
        },
      };
    }
  }
}
