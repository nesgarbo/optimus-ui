import { SearchAndRevealCompositionDoc } from '@/doc/diagram/search-and-reveal/composition-doc';
import { SearchAndRevealExplorerDoc } from '@/doc/diagram/search-and-reveal/explorer-doc';
import { SearchAndRevealHiddenDoc } from '@/doc/diagram/search-and-reveal/hidden-doc';
import { SearchAndRevealQueryDoc } from '@/doc/diagram/search-and-reveal/query-doc';
import { SearchAndRevealRevealDoc } from '@/doc/diagram/search-and-reveal/reveal-doc';
import { SearchAndRevealUsageDoc } from '@/doc/diagram/search-and-reveal/usage-doc';

/**
 * Page "Search and reveal" of the Diagram docs (organization). Sections are the demos of the page, in the order of the original docs; each one is a
 * standalone `*-doc.ts` in `doc/diagram/search-and-reveal/`.
 */
export const SEARCH_AND_REVEAL_PAGE = {
    id: 'search-and-reveal',
    label: 'Search and reveal',
    group: 'organization',
    description: 'Query current-page records and use the graph explorer to select, reveal or inspect unavailable results.',
    children: [
        { id: 'search-and-reveal-usage', label: 'Usage', component: SearchAndRevealUsageDoc },
        { id: 'search-and-reveal-composition', label: 'UI Composition', component: SearchAndRevealCompositionDoc },
        { id: 'search-and-reveal-query', label: 'Query the current page with bounded results', component: SearchAndRevealQueryDoc },
        { id: 'search-and-reveal-explorer', label: 'Use the graph explorer', component: SearchAndRevealExplorerDoc },
        { id: 'search-and-reveal-reveal', label: 'Understand selection, focus and reveal', component: SearchAndRevealRevealDoc },
        { id: 'search-and-reveal-hidden', label: 'Report hidden and collapsed results honestly', component: SearchAndRevealHiddenDoc }
    ] as { id: string; label: string; component: unknown }[]
};
