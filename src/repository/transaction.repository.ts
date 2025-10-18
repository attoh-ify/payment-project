import { ITransaction, Transaction } from "../models/transaction";


export class TransactionRepository {
    static async create(transactionData: Partial<ITransaction>): Promise<ITransaction> {
        const transaction = await Transaction.create(transactionData);
        // TODO create a cron job to track transaction and update status accordingly after that time
        return await transaction.save();
    };
};
