<script lang="ts">
	import { Card } from '$components/ui/card';
	import { Button } from '$components/ui/button';
	import ExpenseList from '$features/expenses/ExpenseList.svelte';
	import ExpenseForm from '$features/expenses/ExpenseForm.svelte';
	import ExpenseByCategory from '$features/expenses/ExpenseByCategory.svelte';
	import IncomeList from '$features/incomes/IncomeList.svelte';
	import IncomeForm from '$features/incomes/IncomeForm.svelte';
	import { formatRupiah } from '$lib/utils/format';
	import { IconPlus, IconShoppingCart, IconWallet } from '@tabler/icons-svelte';
	import type { Expense } from '$features/expenses/expense.schema';
	import type { Income } from '$features/incomes/income.schema';

	let { data } = $props();

	let activeTab = $state<'pengeluaran' | 'pemasukan'>('pengeluaran');
	let expenseFormOpen = $state(false);
	let editingExpense = $state<Expense | null>(null);
	let incomeFormOpen = $state(false);
	let editingIncome = $state<Income | null>(null);

	// Sinkronkan tab jika datang dari query ?tab=pemasukan atau ?tab=pengeluaran
	$effect(() => {
		activeTab = data.initialTab;
	});

	const totalIncome = $derived(data.incomes.reduce((s, i) => s + i.amount, 0));
	const primaryIncome = $derived(
		data.incomes.filter((i) => i.type === 'PRIMARY').reduce((s, i) => s + i.amount, 0)
	);
	const extraIncome = $derived(
		data.incomes.filter((i) => i.type === 'EXTRA').reduce((s, i) => s + i.amount, 0)
	);

	function openExpenseForm(expense: Expense | null) {
		editingExpense = expense;
		expenseFormOpen = true;
	}

	function openIncomeForm(income: Income | null) {
		editingIncome = income;
		incomeFormOpen = true;
	}
</script>

<svelte:head><title>Transaksi · Buku Bulanan</title></svelte:head>

<div class="space-y-stack-lg">
	<div class="flex flex-wrap items-end justify-between gap-stack-md">
		<div class="space-y-stack-xs">
			<h1 class="text-xl font-bold tracking-tight">Transaksi</h1>
			<p class="text-sm text-muted-foreground">
				Catatan pengeluaran harian dan pemasukan siklus berjalan.
			</p>
		</div>

		{#if data.hasActiveCycle}
			{#if activeTab === 'pengeluaran'}
				<Button size="sm" onclick={() => openExpenseForm(null)}>
					<IconPlus />
					Catat Pengeluaran
				</Button>
			{:else}
				<Button size="sm" onclick={() => openIncomeForm(null)}>
					<IconPlus />
					Pemasukan Ekstra
				</Button>
			{/if}
		{/if}
	</div>

	{#if data.hasActiveCycle}
		<!-- Filter Tab: Pengeluaran & Pemasukan (Paritas Tombol Ketat: Icon + Text, size="sm") -->
		<div class="flex items-center gap-stack-sm">
			<Button
				variant={activeTab === 'pengeluaran' ? 'default' : 'outline'}
				size="sm"
				onclick={() => (activeTab = 'pengeluaran')}
			>
				<IconShoppingCart />
				Pengeluaran ({data.expenses.length})
			</Button>
			<Button
				variant={activeTab === 'pemasukan' ? 'default' : 'outline'}
				size="sm"
				onclick={() => (activeTab = 'pemasukan')}
			>
				<IconWallet />
				Pemasukan ({data.incomes.length})
			</Button>
		</div>

		{#if activeTab === 'pengeluaran'}
			<ExpenseByCategory expenses={data.expenses} />
			<ExpenseList expenses={data.expenses} onEdit={openExpenseForm} />
		{:else}
			<Card as="section" padding="base" class="space-y-stack-base">
				<div class="flex items-baseline justify-between gap-stack-sm">
					<p class="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
						Total Pemasukan Siklus Ini
					</p>
					<p class="font-mono text-lg font-bold tracking-tight tabular-nums text-emerald-700 dark:text-emerald-400">
						+{formatRupiah(totalIncome)}
					</p>
				</div>
				<dl class="grid grid-cols-2 gap-stack-base border-t pt-stack-base text-sm">
					<div class="space-y-stack-xs">
						<dt class="text-xs text-muted-foreground">Pemasukan Utama</dt>
						<dd class="font-mono font-semibold tabular-nums">{formatRupiah(primaryIncome)}</dd>
					</div>
					<div class="space-y-stack-xs">
						<dt class="text-xs text-muted-foreground">Pemasukan Ekstra</dt>
						<dd class="font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
							+{formatRupiah(extraIncome)}
						</dd>
					</div>
				</dl>
			</Card>

			<IncomeList incomes={data.incomes} onEdit={openIncomeForm} />
		{/if}
	{:else}
		<Card variant="dashed" padding="lg" class="py-section-lg">
			Belum ada siklus aktif. Mulai siklus dari <a href="/" class="underline">Dashboard</a>.
		</Card>
	{/if}
</div>

<ExpenseForm bind:open={expenseFormOpen} expense={editingExpense} />
<IncomeForm bind:open={incomeFormOpen} income={editingIncome} />
