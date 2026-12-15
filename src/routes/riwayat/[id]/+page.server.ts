import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getCycleById } from '$features/cycles/cycle.queries';
import { getCycleSummary } from '$features/dashboard/dashboard.service';

export const load: PageServerLoad = async ({ params }) => {
	const id = Number(params.id);
	if (!Number.isInteger(id) || id <= 0) error(404, 'Siklus tidak ditemukan');

	const cycle = await getCycleById(id);
	if (!cycle) error(404, 'Siklus tidak ditemukan');

	return {
		summary: await getCycleSummary(cycle)
	};
};
