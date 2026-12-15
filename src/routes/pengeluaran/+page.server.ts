import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { getActiveCycle } from '$features/cycles/cycle.queries';
import {
	createExpense,
	deleteExpense,
	updateExpense
} from '$features/expenses/expense.queries';
import { EXPENSE_CATEGORIES } from '$lib/utils/constants';
import { readPositiveInt, readText } from '$lib/server/form';

// Redirect halaman lama /pengeluaran ke /transaksi?tab=pengeluaran
// Form actions (/pengeluaran?/add, /update, /delete) tetap aktif di sini
export const load: PageServerLoad = async () => {
	redirect(302, '/transaksi?tab=pengeluaran');
};

function parseExpenseForm(form: FormData) {
	const label = readText(form, 'label');
	const amount = readPositiveInt(form, 'amount');
	const date = readText(form, 'date');
	const rawCategory = readText(form, 'category');
	const category = EXPENSE_CATEGORIES.some((c) => c.value === rawCategory) ? rawCategory! : 'Lainnya';
	const note = readText(form, 'note');

	if (!label || !amount || !date) {
		return { error: 'Keterangan, nominal, dan tanggal wajib diisi.' } as const;
	}
	if (category === 'Lainnya' && !note) {
		return { error: 'Catatan wajib diisi jika memilih kategori Lainnya.' } as const;
	}
	return { data: { label, amount, date, category, note } } as const;
}

export const actions: Actions = {
	add: async ({ request }) => {
		const form = await request.formData();
		const active = await getActiveCycle();
		if (!active) return fail(400, { message: 'Belum ada siklus aktif.' });

		const parsed = parseExpenseForm(form);
		if ('error' in parsed) return fail(400, { message: parsed.error });

		await createExpense({ cycleId: active.id, ...parsed.data });
	},

	update: async ({ request }) => {
		const form = await request.formData();
		const id = readPositiveInt(form, 'id');
		if (!id) return fail(400, { message: 'Pengeluaran tidak valid.' });

		const parsed = parseExpenseForm(form);
		if ('error' in parsed) return fail(400, { message: parsed.error });

		await updateExpense(id, parsed.data);
	},

	delete: async ({ request }) => {
		const id = readPositiveInt(await request.formData(), 'id');
		if (!id) return fail(400, { message: 'Pengeluaran tidak valid.' });
		await deleteExpense(id);
	}
};
