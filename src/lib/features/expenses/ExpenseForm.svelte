<script lang="ts">
	import { enhance } from '$app/forms';
	import { Button } from '$components/ui/button';
	import { Input } from '$components/ui/input';
	import { Label } from '$components/ui/label';
	import { Select } from '$components/ui/select';
	import * as Dialog from '$components/ui/dialog';
	import { EXPENSE_CATEGORIES } from '$lib/utils/constants';
	import { formatRupiah } from '$lib/utils/format';
	import { todayISO } from '$lib/utils/date';
	import { IconLoader2, IconCheck, IconX } from '@tabler/icons-svelte';
	import type { Expense } from './expense.schema';

	let {
		open = $bindable(false),
		expense = null
	}: {
		open?: boolean;
		/** null = mode tambah, berisi data = mode edit */
		expense?: Expense | null;
	} = $props();

	const isEdit = $derived(expense !== null);
	let label = $state('');
	let amount = $state<number>();
	let date = $state(todayISO());
	let category = $state('Makanan');
	let note = $state('');
	let submitting = $state(false);
	let errorMsg = $state<string | null>(null);

	// Kategori "Lainnya" wajib mengisi catatan agar rincian pengeluaran tetap jelas di akhir bulan
	const isNoteRequired = $derived(category === 'Lainnya');

	$effect(() => {
		if (open) {
			label = expense?.label ?? '';
			amount = expense?.amount;
			date = expense?.date ?? todayISO();
			category = expense?.category ?? 'Makanan';
			note = expense?.note ?? '';
			submitting = false;
			errorMsg = null;
		}
	});
</script>

<Dialog.Root bind:open>
	<Dialog.Content>
		<div class="space-y-stack-xs">
			<Dialog.Title class="text-lg font-semibold tracking-tight">
				{isEdit ? 'Edit Pengeluaran' : 'Catat Pengeluaran'}
			</Dialog.Title>
			<Dialog.Description class="text-sm text-muted-foreground">
				{isEdit ? 'Perbarui detail pengeluaran harian ini.' : 'Pengeluaran di luar tagihan wajib.'}
			</Dialog.Description>
		</div>
		<form
			method="POST"
			action={isEdit ? '/pengeluaran?/update' : '/pengeluaran?/add'}
			class="space-y-stack-md"
			use:enhance={() => {
				submitting = true;
				errorMsg = null;
				return async ({ result, update }) => {
					await update();
					submitting = false;
					if (result.type === 'success') {
						open = false;
					} else if (result.type === 'failure') {
						errorMsg = (result.data as { message?: string } | undefined)?.message ?? 'Gagal menyimpan.';
					}
				};
			}}
		>
			{#if expense}<input type="hidden" name="id" value={expense.id} />{/if}
			<div class="grid gap-stack-sm">
				<Label for="expLabel">Keterangan</Label>
				<Input id="expLabel" name="label" bind:value={label} placeholder="Makan siang" required />
			</div>
			<div class="grid grid-cols-2 gap-stack-base">
				<div class="grid gap-stack-sm">
					<Label for="expAmount">Nominal (Rp)</Label>
					<Input
						id="expAmount"
						name="amount"
						type="number"
						min="1"
						inputmode="numeric"
						bind:value={amount}
						required
					/>
				</div>
				<div class="grid gap-stack-sm">
					<Label for="expDate">Tanggal</Label>
					<Input id="expDate" name="date" type="date" bind:value={date} required />
				</div>
			</div>
			{#if amount}
				<p class="font-mono text-xs text-muted-foreground">{formatRupiah(amount)}</p>
			{/if}
			<div class="grid gap-stack-sm">
				<Label for="expCategory">Kategori</Label>
				<Select id="expCategory" name="category" bind:value={category}>
					{#each EXPENSE_CATEGORIES as cat (cat.value)}
						<option value={cat.value}>{cat.label}</option>
					{/each}
				</Select>
			</div>
			<div class="grid gap-stack-sm">
				<Label for="expNote">
					Catatan
					{#if isNoteRequired}
						<span class="text-amber-600 dark:text-amber-400">(wajib untuk Lainnya)</span>
					{:else}
						<span class="text-muted-foreground">(opsional)</span>
					{/if}
				</Label>
				<Input
					id="expNote"
					name="note"
					bind:value={note}
					required={isNoteRequired}
					placeholder={isNoteRequired ? 'Jelaskan pengeluaran ini untuk apa...' : ''}
				/>
			</div>
			{#if errorMsg}
				<p class="text-xs font-medium text-red-600 dark:text-red-400">{errorMsg}</p>
			{/if}
			<div class="flex justify-end gap-stack-sm pt-stack-sm">
				<Button variant="outline" onclick={() => (open = false)} disabled={submitting}>
					<IconX />
					Batal
				</Button>
				<Button type="submit" disabled={submitting}>
					{#if submitting}
						<IconLoader2 class="animate-spin" />
					{:else}
						<IconCheck />
					{/if}
					Simpan
				</Button>
			</div>
		</form>
	</Dialog.Content>
</Dialog.Root>
