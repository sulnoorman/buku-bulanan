import type { PageServerLoad } from './$types';
import { getCycleOverviewList } from '$features/dashboard/dashboard.service';

export const load: PageServerLoad = async () => {
	return { summaries: await getCycleOverviewList() };
};
