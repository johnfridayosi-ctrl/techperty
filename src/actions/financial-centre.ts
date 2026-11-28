"use server";

import * as financialLedger from "@/lib/financial-ledger";

export async function getFinancialCentreSummaryAction(userId?: number) {
  return financialLedger.getFinancialCentreSummary(userId);
}

export async function getMemberLedgerTransactionsAction(params: {
  userId?: number;
  balanceType?: any;
  limit?: number;
}) {
  return financialLedger.getMemberLedgerTransactions(params);
}

export async function getTransactionReceiptDataAction(reference: string) {
  return financialLedger.getTransactionReceiptData(reference);
}

export async function getReconciliationReportAction(userId?: number) {
  return financialLedger.getReconciliationReport(userId);
}
