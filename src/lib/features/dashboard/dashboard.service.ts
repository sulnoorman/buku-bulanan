import { sql } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { monthlyBills } from '../bills/bill.schema';
import { incomes as incomesTable } from '../incomes/income.schema';
import { expenses as expensesTable } from '../expenses/expense.schema';
import {
	getBillsByCycle,
	getBillsByCycleIds,
	getBillsForActiveCycle
} from '../bills/bill.queries';
import { toBillView } from '../bills/bill.service';
import type { Bill } from '../bills/bill.schema';
import {
	getIncomesByCycle,
	getIncomesByCycleIds,
	getIncomesForActiveCycle
} from '../incomes/income.queries';
import type { Income } from '../incomes/income.schema';
import {
	getExpensesByCycle,
	getExpensesByCycleIds,
	getExpensesForActiveCycle
} from '../expenses/expense.queries';
import type { Expense } from '../expenses/expense.schema';
import {
	getActiveCycle,
	getAllCycles,
	getCompletedCycles,
	getLatestCycle
} from '../cycles/cycle.queries';
import type { Cycle } from '../cycles/cycle.schema';
import { daysUntil, nextResetDate } from '$lib/utils/date';

const sum = (rows: { amount: number }[]) => rows.reduce((total, r) => total + r.amount, 0);

export function buildCycleSummary(
	cycle: Cycle,
	rawBills: Bill[],
	incomes: Income[],
	expenses: Expense[]
) {
	const bills = rawBills.map((b) => toBillView(b, cycle.startDate));
	const doneCount = bills.filter((b) => b.status === 'PAID').length;

	const totalIncome = sum(incomes);
	const totalBills = sum(bills);
	const totalPaid = bills.reduce((s, b) => s + b.paidAmount, 0);
	const totalUnpaid = bills.reduce((s, b) => s + b.remainingAmount, 0);
	const totalExpenses = sum(expenses);
	const balance = totalIncome - totalPaid - totalExpenses;
	const safeToSpend = balance - totalUnpaid;

	const nextReset = nextResetDate(cycle.startDate, cycle.dueDay);
	const daysRemaining = Math.max(1, daysUntil(nextReset));
	const dailySafeToSpend = safeToSpend > 0 ? Math.floor(safeToSpend / daysRemaining) : 0;

	return {
		cycle,
		bills,
		incomes,
		expenses,
		totals: {
			income: totalIncome,
			bills: totalBills,
			paid: totalPaid,
			unpaid: totalUnpaid,
			expenses: totalExpenses,
			balance,
			safeToSpend,
			dailySafeToSpend,
			daysRemaining,
			nextReset
		},
		counts: { paid: doneCount, total: bills.length }
	};
}

export async function getCycleSummary(cycle: Cycle) {
	const [rawBills, incomes, expenses] = await Promise.all([
		getBillsByCycle(cycle.id),
		getIncomesByCycle(cycle.id),
		getExpensesByCycle(cycle.id)
	]);
	return buildCycleSummary(cycle, rawBills, incomes, expenses);
}

/**
 * Ambil seluruh data Dashboard dalam SATU kali round-trip paralel ke Turso
 * (tidak menunggu getActiveCycle selesai dulu baru query tagihan/pemasukan/pengeluaran).
 */
export async function getActiveDashboardData() {
	const [active, latest, rawBills, incomes, expenses] = await Promise.all([
		getActiveCycle(),
		getLatestCycle(),
		getBillsForActiveCycle(),
		getIncomesForActiveCycle(),
		getExpensesForActiveCycle()
	]);

	return {
		active,
		latest: active ?? latest,
		summary: active ? buildCycleSummary(active, rawBills, incomes, expenses) : null
	};
}

/**
 * Ambil seluruh riwayat siklus dalam 2 langkah batch (bukan 3*N query per siklus).
 */
export async function getCompletedCycleSummaries() {
	const cycles = await getCompletedCycles();
	if (cycles.length === 0) return [];

	const ids = cycles.map((c) => c.id);
	const [allBills, allIncomes, allExpenses] = await Promise.all([
		getBillsByCycleIds(ids),
		getIncomesByCycleIds(ids),
		getExpensesByCycleIds(ids)
	]);

	return cycles.map((cycle) =>
		buildCycleSummary(
			cycle,
			allBills.filter((b) => b.cycleId === cycle.id),
			allIncomes.filter((i) => i.cycleId === cycle.id),
			allExpenses.filter((e) => e.cycleId === cycle.id)
		)
	);
}

export type CycleOverview = {
	cycle: Cycle;
	totals: {
		income: number;
		paid: number;
		expenses: number;
		balance: number;
	};
	counts: {
		paid: number;
		total: number;
	};
};

/**
 * Query ringan khusus daftar `/riwayat`:
 * Hanya mengambil agregasi SUM & COUNT per siklus di level SQL (tidak memuat baris transaksi satu per satu).
 */
export async function getCycleOverviewList(): Promise<CycleOverview[]> {
	const [allCycles, incomeSums, expenseSums, billAggs] = await Promise.all([
		getAllCycles(),
		db
			.select({
				cycleId: incomesTable.cycleId,
				total: sql<number>`COALESCE(SUM(${incomesTable.amount}), 0)`
			})
			.from(incomesTable)
			.groupBy(incomesTable.cycleId),
		db
			.select({
				cycleId: expensesTable.cycleId,
				total: sql<number>`COALESCE(SUM(${expensesTable.amount}), 0)`
			})
			.from(expensesTable)
			.groupBy(expensesTable.cycleId),
		db
			.select({
				cycleId: monthlyBills.cycleId,
				paidAmount: sql<number>`COALESCE(SUM(CASE WHEN ${monthlyBills.paidCount} >= ${monthlyBills.installments} THEN ${monthlyBills.amount} ELSE (${monthlyBills.amount} / ${monthlyBills.installments}) * ${monthlyBills.paidCount} END), 0)`,
				paidCount: sql<number>`COALESCE(SUM(CASE WHEN ${monthlyBills.status} = 'PAID' THEN 1 ELSE 0 END), 0)`,
				totalCount: sql<number>`COUNT(*)`
			})
			.from(monthlyBills)
			.groupBy(monthlyBills.cycleId)
	]);

	const incomeMap = new Map(incomeSums.map((r) => [r.cycleId, Number(r.total)]));
	const expenseMap = new Map(expenseSums.map((r) => [r.cycleId, Number(r.total)]));
	const billMap = new Map(billAggs.map((r) => [r.cycleId, r]));

	return allCycles.map((cycle) => {
		const income = incomeMap.get(cycle.id) ?? 0;
		const expenses = expenseMap.get(cycle.id) ?? 0;
		const b = billMap.get(cycle.id);
		const paid = Number(b?.paidAmount ?? 0);

		return {
			cycle,
			totals: {
				income,
				paid,
				expenses,
				balance: income - paid - expenses
			},
			counts: {
				paid: Number(b?.paidCount ?? 0),
				total: Number(b?.totalCount ?? 0)
			}
		};
	});
}

export type CycleSummary = ReturnType<typeof buildCycleSummary>;
