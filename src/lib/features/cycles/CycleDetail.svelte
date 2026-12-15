<script lang="ts">
	import { Badge } from '$components/ui/badge';
	import { Button } from '$components/ui/button';
	import { formatRupiah, formatTanggalPendek } from '$lib/utils/format';
	import { IconShoppingCart, IconReceipt2, IconWallet } from '@tabler/icons-svelte';
	import type { CycleSummary } from '$features/dashboard/dashboard.service';

	let { summary }: { summary: CycleSummary } = $props();

	let activeTab = $state<'expenses' | 'bills' | 'incomes'>('expenses');

	const CATEGORY_COLORS: Record<string, string> = {
		Makanan: '#f59e0b', // amber-500
		Transport: '#3b82f6', // blue-500
		Belanja: '#8b5cf6', // violet-500
		Hiburan: '#ec4899', // pink-500
		Kesehatan: '#10b981', // emerald-500
		Lainnya: '#64748b' // slate-500
	};

	const categoryBreakdown = $derived.by(() => {
		const map = new Map<string, { amount: number; count: number }>();
		for (const e of summary.expenses) {
			const prev = map.get(e.category) ?? { amount: 0, count: 0 };
			map.set(e.category, { amount: prev.amount + e.amount, count: prev.count + 1 });
		}
		const total = summary.totals.expenses;
		let offset = 0;
		return [...map.entries()]
			.sort((a, b) => b[1].amount - a[1].amount)
			.map(([category, info]) => {
				const pct = total > 0 ? (info.amount / total) * 100 : 0;
				const item = {
					category,
					amount: info.amount,
					count: info.count,
					pct,
					color: CATEGORY_COLORS[category] ?? '#64748b',
					offset
				};
				offset += pct;
				return item;
			});
	});

	// Rasio alokasi pemasukan: Tagihan vs Pengeluaran Harian vs Sisa
	const cashflowRatio = $derived.by(() => {
		const inc = summary.totals.income;
		if (inc <= 0) return { billsPct: 0, expPct: 0, savePct: 0 };
		const billsPct = Math.min(100, Math.round((summary.totals.paid / inc) * 100));
		const expPct = Math.min(100 - billsPct, Math.round((summary.totals.expenses / inc) * 100));
		const savePct = Math.max(0, 100 - billsPct - expPct);
		return { billsPct, expPct, savePct };
	});

	// Keliling lingkaran SVG (r = 15.9155 → circumference = 100, memudahkan perhitungan persen langsung)
	const RADIUS = 15.91549430918954;
</script>

<div class="space-y-stack-md border-t pt-stack-md">
	<!-- 1. Rasio Alokasi Pemasukan -->
	<div class="space-y-stack-sm">
		<div class="flex flex-wrap items-center justify-between gap-stack-xs text-xs">
			<span class="font-semibold uppercase tracking-wider text-muted-foreground">
				Alokasi Pemasukan
			</span>
			<span class="font-mono text-muted-foreground tabular-nums">
				Sisa / Tabungan: <strong class="text-foreground">{cashflowRatio.savePct}%</strong>
			</span>
		</div>
		<div class="flex h-2.5 overflow-hidden rounded-full bg-muted">
			{#if cashflowRatio.billsPct > 0}
				<div
					class="h-full bg-slate-500 dark:bg-slate-400"
					style="width: {cashflowRatio.billsPct}%"
					title="Tagihan Wajib: {cashflowRatio.billsPct}%"
				></div>
			{/if}
			{#if cashflowRatio.expPct > 0}
				<div
					class="h-full bg-amber-500"
					style="width: {cashflowRatio.expPct}%"
					title="Pengeluaran Harian: {cashflowRatio.expPct}%"
				></div>
			{/if}
			{#if cashflowRatio.savePct > 0}
				<div
					class="h-full bg-emerald-500"
					style="width: {cashflowRatio.savePct}%"
					title="Sisa: {cashflowRatio.savePct}%"
				></div>
			{/if}
		</div>
		<div class="flex flex-wrap gap-x-stack-md gap-y-stack-xs text-xs text-muted-foreground">
			<span class="inline-flex items-center gap-stack-xs">
				<span class="size-2 rounded-full bg-slate-500 dark:bg-slate-400"></span>
				Tagihan {cashflowRatio.billsPct}%
			</span>
			<span class="inline-flex items-center gap-stack-xs">
				<span class="size-2 rounded-full bg-amber-500"></span>
				Harian {cashflowRatio.expPct}%
			</span>
			<span class="inline-flex items-center gap-stack-xs">
				<span class="size-2 rounded-full bg-emerald-500"></span>
				Sisa {cashflowRatio.savePct}%
			</span>
		</div>
	</div>

	<!-- 2. Donut Chart & Rincian Pengeluaran per Kategori -->
	<div class="space-y-stack-base rounded-control border bg-muted/25 p-card-base">
		<p class="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
			Pengeluaran per Kategori
		</p>

		{#if categoryBreakdown.length === 0}
			<p class="py-stack-sm text-xs text-muted-foreground">
				Tidak ada pengeluaran harian yang tercatat pada siklus ini.
			</p>
		{:else}
			<div class="flex flex-col items-center gap-stack-lg sm:flex-row sm:items-center">
				<!-- SVG Donut Chart -->
				<div class="relative size-36 shrink-0">
					<svg viewBox="0 0 42 42" class="size-full -rotate-90">
						<circle
							cx="21"
							cy="21"
							r={RADIUS}
							fill="transparent"
							stroke="currentColor"
							stroke-width="6"
							class="text-muted"
						/>
						{#each categoryBreakdown as seg (seg.category)}
							<circle
								cx="21"
								cy="21"
								r={RADIUS}
								fill="transparent"
								stroke={seg.color}
								stroke-width="6"
								stroke-dasharray="{seg.pct} {100 - seg.pct}"
								stroke-dashoffset={-seg.offset}
							/>
						{/each}
					</svg>
					<div class="absolute inset-0 flex flex-col items-center justify-center text-center">
						<span class="text-[10px] uppercase tracking-wider text-muted-foreground">Total</span>
						<span class="font-mono text-xs font-bold tabular-nums">
							{formatRupiah(summary.totals.expenses)}
						</span>
					</div>
				</div>

				<!-- Legend & Jumlah per Kategori -->
				<ul class="w-full flex-1 space-y-stack-sm">
					{#each categoryBreakdown as item (item.category)}
						<li class="flex items-center justify-between gap-stack-sm text-sm">
							<div class="flex min-w-0 items-center gap-stack-sm">
								<span
									class="size-2.5 shrink-0 rounded-full"
									style="background-color: {item.color}"
								></span>
								<span class="truncate font-medium">{item.category}</span>
								<span class="shrink-0 text-xs text-muted-foreground">
									({item.count}× · {Math.round(item.pct)}%)
								</span>
							</div>
							<span class="shrink-0 font-mono text-xs font-semibold tabular-nums">
								{formatRupiah(item.amount)}
							</span>
						</li>
					{/each}
				</ul>
			</div>
		{/if}
	</div>

	<!-- 3. Rincian Transaksi (Tabs dengan Paritas Tombol Ketat: Icon + Text, size="sm") -->
	<div class="space-y-stack-base">
		<div class="flex flex-wrap gap-stack-xs">
			<Button
				variant={activeTab === 'expenses' ? 'default' : 'outline'}
				size="sm"
				onclick={() => (activeTab = 'expenses')}
			>
				<IconShoppingCart />
				Pengeluaran ({summary.expenses.length})
			</Button>
			<Button
				variant={activeTab === 'bills' ? 'default' : 'outline'}
				size="sm"
				onclick={() => (activeTab = 'bills')}
			>
				<IconReceipt2 />
				Tagihan ({summary.bills.length})
			</Button>
			<Button
				variant={activeTab === 'incomes' ? 'default' : 'outline'}
				size="sm"
				onclick={() => (activeTab = 'incomes')}
			>
				<IconWallet />
				Pemasukan ({summary.incomes.length})
			</Button>
		</div>

		{#if activeTab === 'expenses'}
			{#if summary.expenses.length === 0}
				<p class="rounded-control border border-dashed py-card-base text-center text-xs text-muted-foreground">
					Belum ada pengeluaran harian.
				</p>
			{:else}
				<ul class="divide-y rounded-control border">
					{#each summary.expenses as exp (exp.id)}
						<li class="flex items-start justify-between gap-stack-base px-card-sm py-stack-sm text-sm">
							<div class="min-w-0 flex-1 space-y-stack-xs">
								<div class="flex flex-wrap items-center gap-stack-xs">
									<span class="font-medium">{exp.label}</span>
									<Badge variant="outline">{exp.category}</Badge>
								</div>
								<p class="text-xs text-muted-foreground">
									<span class="font-mono">{formatTanggalPendek(exp.date)}</span>
									{#if exp.note}· {exp.note}{/if}
								</p>
							</div>
							<span class="shrink-0 font-mono text-xs font-semibold tabular-nums">
								−{formatRupiah(exp.amount)}
							</span>
						</li>
					{/each}
				</ul>
			{/if}
		{:else if activeTab === 'bills'}
			{#if summary.bills.length === 0}
				<p class="rounded-control border border-dashed py-card-base text-center text-xs text-muted-foreground">
					Tidak ada tagihan wajib.
				</p>
			{:else}
				<ul class="divide-y rounded-control border">
					{#each summary.bills as bill (bill.id)}
						{@const skippedAll = bill.status === 'PAID' && bill.paidCount === 0}
						<li class="flex items-center justify-between gap-stack-base px-card-sm py-stack-sm text-sm">
							<div class="min-w-0 flex-1 space-y-stack-xs">
								<div class="flex flex-wrap items-center gap-stack-xs">
									<span class="font-medium">{bill.name}</span>
									{#if skippedAll}
										<Badge variant="outline">Dilewati</Badge>
									{:else if bill.status === 'PAID'}
										<Badge variant="success">Lunas</Badge>
									{:else}
										<Badge variant="warning">Belum Bayar</Badge>
									{/if}
								</div>
								{#if bill.installments > 1}
									<p class="font-mono text-xs text-muted-foreground">
										{bill.paidCount}/{bill.installments} dibayar
										{#if bill.skippedCount > 0}· {bill.skippedCount} dilewati{/if}
									</p>
								{/if}
							</div>
							<span class="shrink-0 font-mono text-xs font-semibold tabular-nums">
								{formatRupiah(bill.paidAmount)}
							</span>
						</li>
					{/each}
				</ul>
			{/if}
		{:else}
			<ul class="divide-y rounded-control border">
				{#each summary.incomes as inc (inc.id)}
					<li class="flex items-center justify-between gap-stack-base px-card-sm py-stack-sm text-sm">
						<div class="flex items-center gap-stack-xs">
							<span class="font-medium">{inc.label}</span>
							<Badge variant={inc.type === 'PRIMARY' ? 'secondary' : 'outline'}>
								{inc.type === 'PRIMARY' ? 'Utama' : 'Ekstra'}
							</Badge>
						</div>
						<span class="shrink-0 font-mono text-xs font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
							+{formatRupiah(inc.amount)}
						</span>
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</div>
