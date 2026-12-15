<script lang="ts">
	import { Card } from '$components/ui/card';
	import { Badge } from '$components/ui/badge';
	import { Button } from '$components/ui/button';
	import CycleAnalyticsChart from './CycleAnalyticsChart.svelte';
	import { formatRupiah, formatTanggal } from '$lib/utils/format';
	import { IconArrowRight } from '@tabler/icons-svelte';
	import type { CycleOverview } from '$features/dashboard/dashboard.service';

	let { summaries }: { summaries: CycleOverview[] } = $props();
</script>

{#if summaries.length === 0}
	<Card variant="dashed" padding="lg" class="py-section-lg">
		Belum ada siklus yang tercatat.
	</Card>
{:else}
	<div class="space-y-stack-lg">
		<!-- Grafik Tren Antar Siklus (default 3 terakhir, bisa lihat semua) -->
		<CycleAnalyticsChart {summaries} />

		<!-- Daftar Ringkas Siklus (Detail diambil on-demand di halaman /riwayat/[id]) -->
		<ul class="space-y-stack-base">
			{#each summaries as { cycle, totals, counts } (cycle.id)}
				<Card as="li" padding="base" class="space-y-stack-base">
					<div class="flex flex-wrap items-start justify-between gap-stack-sm">
						<div class="space-y-stack-xs">
							<div class="flex flex-wrap items-center gap-stack-xs">
								<span class="font-mono text-base font-bold tracking-tight">
									Siklus #{cycle.cycleNumber}
								</span>
								{#if cycle.status === 'ACTIVE'}
									<Badge variant="success">Berjalan</Badge>
								{:else}
									<Badge variant="outline">Selesai</Badge>
								{/if}
								<Badge variant="secondary">{counts.paid}/{counts.total} lunas</Badge>
							</div>
							<p class="text-xs text-muted-foreground">
								{formatTanggal(cycle.startDate)} – {cycle.endDate ? formatTanggal(cycle.endDate) : 'Sekarang'}
							</p>
						</div>

						<Button variant="outline" size="sm" href="/riwayat/{cycle.id}">
							<IconArrowRight />
							Lihat Detail
						</Button>
					</div>

					<!-- Ringkasan 4 Angka Utama -->
					<dl class="grid grid-cols-2 gap-stack-sm border-t pt-stack-base text-sm sm:grid-cols-4">
						<div class="space-y-stack-xs">
							<dt class="text-xs text-muted-foreground">Pemasukan</dt>
							<dd class="font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
								+{formatRupiah(totals.income)}
							</dd>
						</div>
						<div class="space-y-stack-xs">
							<dt class="text-xs text-muted-foreground">Tagihan dibayar</dt>
							<dd class="font-mono font-medium tabular-nums">−{formatRupiah(totals.paid)}</dd>
						</div>
						<div class="space-y-stack-xs">
							<dt class="text-xs text-muted-foreground">Pengeluaran harian</dt>
							<dd class="font-mono font-medium tabular-nums">−{formatRupiah(totals.expenses)}</dd>
						</div>
						<div class="space-y-stack-xs">
							<dt class="text-xs text-muted-foreground">
								{cycle.status === 'ACTIVE' ? 'Saldo kas' : 'Sisa akhir'}
							</dt>
							<dd
								class="font-mono font-semibold tabular-nums {totals.balance < 0
									? 'text-red-600 dark:text-red-400'
									: 'text-emerald-700 dark:text-emerald-400'}"
							>
								{formatRupiah(totals.balance)}
							</dd>
						</div>
					</dl>
				</Card>
			{/each}
		</ul>
	</div>
{/if}
