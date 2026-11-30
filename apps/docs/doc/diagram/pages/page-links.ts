import { PageLinksFollowDoc } from '@/doc/diagram/page-links/follow-doc';
import { PageLinksHostDoc } from '@/doc/diagram/page-links/host-doc';
import { PageLinksUnavailableDoc } from '@/doc/diagram/page-links/unavailable-doc';
import { PageLinksUsageDoc } from '@/doc/diagram/page-links/usage-doc';

/**
 * Page "Page links" of the Diagram docs (organization). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/page-links/`.
 */
export const PAGE_LINKS_PAGE = {
    id: 'page-links',
    label: 'Page links',
    group: 'organization',
    description: 'Follow a node link to a page or task, then let the host navigate and reveal its destination.',
    children: [
        { id: 'page-links-usage', label: 'Usage', component: PageLinksUsageDoc },
        { id: 'page-links-follow', label: 'Follow a page or a specific task', component: PageLinksFollowDoc },
        { id: 'page-links-host', label: 'Let the application choose navigation and reveal', component: PageLinksHostDoc },
        { id: 'page-links-unavailable', label: 'Handle unavailable references', component: PageLinksUnavailableDoc }
    ] as { id: string; label: string; component: unknown }[]
};
