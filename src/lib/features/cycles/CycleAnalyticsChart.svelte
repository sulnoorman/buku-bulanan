<script lang="ts">
	import { Card } from '$components/ui/card';
	import { Button } from '$components/ui/button';
	import { formatRupiah, formatRupiahShort, formatTanggalPendek } from '$lib/utils/format';
	import { IconChartBar, IconList } from '@tabler/icons-svelte';
	import type { CycleOverview } from '$features/dashboard/dashboard.service';

	let { summaries }: { summaries: CycleOverview[] } = $props();

	let showAll = $state(false);

	// Default tampil 3 siklus terakhir agar ringkas di layar HP, dengan opsi lihat semua
	const visibleSummaries = $derived(showAll ? summaries : summaries.slice(0, 3));
	// Urutkan kronologis (siklus lama → baru) untuk pembacaan tren
	const chartData = $derived([...visibleSummaries].reverse());

	const maxValue = $derived(
		Math.max(
			1,
			...chartData.map((s) => Math.max(s.totals.income, s.totals.paid + s.totals.expenses))
		)
	);
</script>

{#if chartData.length > 0}
	<Card as="section" padding="base" class="space-y-stack-md">
		<div class="flex flex-wrap items-start justify-between gap-stack-sm">
			<div class="space-y-stack-xs">
				<p class="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
					Tren Arus Kas {showAll ? `(Semua · ${summaries.length} Siklus)` : '(3 Siklus Terakhir)'}
				</p>
				<p class="text-xs text-muted-foreground">
					Perbandingan pemasukan, tagihan wajib, dan pengeluaran harian.
				</p>
			</div>

			{#if summaries.length > 3}
				<div class="flex items-center gap-stack-xs">
					<Button
						variant={!showAll ? 'default' : 'outline'}
						size="sm"
						onclick={() => (showAll = false)}
					>
						<IconChartBar />
						3 Terakhir
					</Button>
					<Button
						variant={showAll ? 'default' : 'outline'}
						size="sm"
						onclick={() => (showAll = true)}
					>
						<IconList />
						Semua ({summaries.length})
					</Button>
				</div>
			{/if}
		</div>

		<div class="flex flex-wrap items-center gap-stack-base text-xs text-muted-foreground">
			<span class="inline-flex items-center gap-stack-xs">
				<span class="size-2.5 rounded-sm bg-emerald-500"></span> Pemasukan
			</span>
			<span class="inline-flex items-center gap-stack-xs">
				<span class="size-2.5 rounded-sm bg-slate-500 dark:bg-slate-400"></span> Tagihan
			</span>
			<span class="inline-flex items-center gap-stack-xs">
				<span class="size-2.5 rounded-sm bg-amber-500"></span> Pengeluaran
			</span>
		</div>

		<!-- Grafik Batang Responsif (Murni CSS/HTML — tajam di semua layar & mendukung dark mode) -->
		<div class="space-y-stack-base">
			{#each chartData as s (s.cycle.id)}
				{@const totalOut = s.totals.paid + s.totals.expenses}
				{@const incomePct = Math.round((s.totals.income / maxValue) * 100)}
				{@const billsPct = Math.round((s.totals.paid / maxValue) * 100)}
				{@const expPct = Math.round((s.totals.expenses / maxValue) * 100)}

				<div class="space-y-stack-xs">
					<div class="flex items-baseline justify-between gap-stack-sm text-xs">
						<span class="font-semibold">
							Siklus #{s.cycle.cycleNumber}
							<span class="font-normal text-muted-foreground">
								({formatTanggalPendek(s.cycle.startDate)}{s.cycle.status === 'ACTIVE' ? ' · Aktif' : ''})
							</span>
						</span>
						<span class="font-mono text-muted-foreground tabular-nums">
							Keluar {formatRupiahShort(totalOut)} / {formatRupiahShort(s.totals.income)}
						</span>
					</div>

					<!-- Bar Pemasukan -->
					<div class="flex items-center gap-stack-sm">
						<div class="h-2 flex-1 overflow-hidden rounded-full bg-muted">
							<div
								class="h-full rounded-full bg-emerald-500 transition-all duration-300"
								style="width: {incomePct}%"
								title="Pemasukan: {formatRupiah(s.totals.income)}"
							></div>
						</div>
					</div>

					<!-- Bar Gabungan Pengeluaran (Tagihan + Harian) -->
					<div class="flex items-center gap-stack-sm">
						<div class="flex h-2 flex-1 overflow-hidden rounded-full bg-muted">
							{#if billsPct > 0}
								<div
									class="h-full bg-slate-500 transition-all duration-300 dark:bg-slate-400"
									style="width: {billsPct}%"
									title="Tagihan dibayar: {formatRupiah(s.totals.paid)}"
								></div>
							{/if}
							{#if expPct > 0}
								<div
									class="h-full bg-amber-500 transition-all duration-300"
									style="width: {expPct}%"
									title="Pengeluaran harian: {formatRupiah(s.totals.expenses)}"
								></div>
							{/if}
						</div>
					</div>
				</div>
			{/each}
		</div>
	</Card>
{/if}
