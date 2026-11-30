import { OrganizationChartRefreshDoc } from '@/doc/diagram/organization-chart/refresh-the-directory-then-arrange-doc';
import { OrganizationChartUsageDoc } from '@/doc/diagram/organization-chart/usage-doc';
import { OrganizationChartDataDoc } from '@/doc/diagram/organization-chart/separate-business-data-from-placement-doc';
import { OrganizationChartConnectDoc } from '@/doc/diagram/organization-chart/connect-your-directory-doc';

/**
 * Page "Organization Chart" of the Diagram docs (examples). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/organization-chart/`.
 */
export const ORGANIZATION_CHART_PAGE = {
    id: 'organization-chart',
    label: 'Organization Chart',
    group: 'examples',
    description: 'Map a sample staff directory to a reporting tree and arrange it deliberately.',
    children: [
        { id: 'organization-chart-refresh-the-directory-then-arrange', label: 'Refresh the directory, then arrange', component: OrganizationChartRefreshDoc },
        { id: 'organization-chart-usage', label: 'Usage', component: OrganizationChartUsageDoc },
        { id: 'organization-chart-separate-business-data-from-placement', label: 'Separate business data from placement', component: OrganizationChartDataDoc },
        { id: 'organization-chart-connect-your-directory', label: 'Connect your directory', component: OrganizationChartConnectDoc }
    ] as { id: string; label: string; component: unknown }[]
};
