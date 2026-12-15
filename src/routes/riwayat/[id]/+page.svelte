<script lang="ts">
	import { Card } from '$components/ui/card';
	import { Badge } from '$components/ui/badge';
	import { Button } from '$components/ui/button';
	import CycleDetail from '$features/cycles/CycleDetail.svelte';
	import { formatRupiah, formatTanggal } from '$lib/utils/format';
	import { IconArrowLeft } from '@tabler/icons-svelte';

	let { data } = $props();

	const s = $derived(data.summary);
</script>

<svelte:head><title>Siklus #{s.cycle.cycleNumber} · Buku Bulanan</title></svelte:head>

<div class="space-y-stack-lg">
	<div class="flex flex-wrap items-center justify-between gap-stack-base">
		<div class="space-y-stack-xs">
			<div class="flex flex-wrap items-center gap-stack-xs">
				<h1 class="text-xl font-bold tracking-tight">Siklus #{s.cycle.cycleNumber}</h1>
				{#if s.cycle.status === 'ACTIVE'}
					<Badge variant="success">Berjalan</Badge>
				{:else}
					<Badge variant="outline">Selesai</Badge>
				{/if}
				<Badge variant="secondary">{s.counts.paid}/{s.counts.total} lunas</Badge>
			</div>
			<p class="text-sm text-muted-foreground">
				{formatTanggal(s.cycle.startDate)} – {s.cycle.endDate ? formatTanggal(s.cycle.endDate) : 'Sekarang'}
			</p>
		</div>

		<Button variant="outline" size="sm" href="/riwayat">
			<IconArrowLeft />
			Kembali
		</Button>
	</div>

	<Card padding="base" class="space-y-stack-md">
		<!-- Ringkasan 4 Angka Utama -->
		<dl class="grid grid-cols-2 gap-stack-sm text-sm sm:grid-cols-4">
			<div class="space-y-stack-xs">
				<dt class="text-xs text-muted-foreground">Pemasukan</dt>
				<dd class="font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
					+{formatRupiah(s.totals.income)}
				</dd>
			</div>
			<div class="space-y-stack-xs">
				<dt class="text-xs text-muted-foreground">Tagihan dibayar</dt>
				<dd class="font-mono font-medium tabular-nums">−{formatRupiah(s.totals.paid)}</dd>
			</div>
			<div class="space-y-stack-xs">
				<dt class="text-xs text-muted-foreground">Pengeluaran harian</dt>
				<dd class="font-mono font-medium tabular-nums">−{formatRupiah(s.totals.expenses)}</dd>
			</div>
			<div class="space-y-stack-xs">
				<dt class="text-xs text-muted-foreground">
					{s.cycle.status === 'ACTIVE' ? 'Saldo kas' : 'Sisa akhir'}
				</dt>
				<dd
					class="font-mono font-semibold tabular-nums {s.totals.balance < 0
						? 'text-red-600 dark:text-red-400'
						: 'text-emerald-700 dark:text-emerald-400'}"
				>
					{formatRupiah(s.totals.balance)}
				</dd>
			</div>
		</dl>

		<!-- Analitik Alokasi, Donut Kategori, dan Rincian Transaksi -->
		<CycleDetail summary={s} />
	</Card>
</div>
