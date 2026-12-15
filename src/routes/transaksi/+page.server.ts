import type { PageServerLoad } from './$types';
import { getActiveCycle } from '$features/cycles/cycle.queries';
import { getExpensesForActiveCycle } from '$features/expenses/expense.queries';
import { getIncomesForActiveCycle } from '$features/incomes/income.queries';

export const load: PageServerLoad = async ({ url }) => {
	const [active, expenses, incomes] = await Promise.all([
		getActiveCycle(),
		getExpensesForActiveCycle(),
		getIncomesForActiveCycle()
	]);

	const tabParam = url.searchParams.get('tab');
	const initialTab: 'pengeluaran' | 'pemasukan' =
		tabParam === 'pemasukan' ? 'pemasukan' : 'pengeluaran';

	return {
		hasActiveCycle: !!active,
		expenses: active ? expenses : [],
		incomes: active ? incomes : [],
		initialTab
	};
};
