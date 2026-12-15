<script lang="ts">
	import { enhance } from '$app/forms';
	import { Button } from '$components/ui/button';
	import { Input } from '$components/ui/input';
	import { Label } from '$components/ui/label';
	import * as Dialog from '$components/ui/dialog';
	import { formatRupiah } from '$lib/utils/format';
	import { IconLoader2, IconCheck, IconX } from '@tabler/icons-svelte';
	import type { Income } from './income.schema';

	let {
		open = $bindable(false),
		income = null
	}: {
		open?: boolean;
		/** null = mode tambah pemasukan ekstra, berisi data = mode edit */
		income?: Income | null;
	} = $props();

	const isEdit = $derived(income !== null);
	let label = $state('');
	let amount = $state<number>();
	let submitting = $state(false);
	let errorMsg = $state<string | null>(null);

	$effect(() => {
		if (open) {
			label = income?.label ?? '';
			amount = income?.amount;
			submitting = false;
			errorMsg = null;
		}
	});
</script>

<Dialog.Root bind:open>
	<Dialog.Content>
		<div class="space-y-stack-xs">
			<Dialog.Title class="text-lg font-semibold tracking-tight">
				{isEdit ? 'Edit Pemasukan' : 'Tambah Pemasukan Ekstra'}
			</Dialog.Title>
			<Dialog.Description class="text-sm text-muted-foreground">
				{isEdit
					? 'Perbarui keterangan atau nominal pemasukan siklus ini.'
					: 'Freelance, bonus, THR, dll. Langsung menambah Safe-to-Spend.'}
			</Dialog.Description>
		</div>
		<form
			method="POST"
			action={isEdit ? '/?/updateIncome' : '/?/addIncome'}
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
			{#if income}<input type="hidden" name="id" value={income.id} />{/if}
			<div class="grid gap-stack-sm">
				<Label for="incLabel">Keterangan</Label>
				<Input id="incLabel" name="label" bind:value={label} placeholder="Freelance" required />
			</div>
			<div class="grid gap-stack-sm">
				<Label for="incAmount">Nominal (Rp)</Label>
				<Input
					id="incAmount"
					name="amount"
					type="number"
					min="1"
					inputmode="numeric"
					bind:value={amount}
					required
				/>
				{#if amount}
					<p class="font-mono text-xs text-muted-foreground">{formatRupiah(amount)}</p>
				{/if}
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
