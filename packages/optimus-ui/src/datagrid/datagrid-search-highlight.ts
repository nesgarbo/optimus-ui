import type { DataGridSearchMatch } from '@openng/optimus-ui/types/datagrid';
import type { DataGridRootBase } from './datagrid-root';

/**
 * Paints the matched text of a search through the CSS Custom Highlight API, as `::highlight(p-data-grid-search)` and
 * `::highlight(p-data-grid-search-current)` (the colours are the `--p-data-grid-search-background` and `--p-data-grid-search-current-background`
 * tokens). The names are the page's, so grids on one page share them: every grid keeps its ranges in a registry and the two highlights are built
 * from all of them.
 *
 * @internal
 */
const OWNERS = new Map<object, { current: Range[]; match: Range[] }>();

const supported = (): boolean => typeof CSS !== 'undefined' && 'highlights' in CSS && typeof Highlight !== 'undefined';

function publish(): void {
    if (!supported()) return;
    const match = new Highlight();
    const current = new Highlight();
    current.priority = 1;
    for (const ranges of OWNERS.values()) {
        for (const range of ranges.match) match.add(range);
        for (const range of ranges.current) current.add(range);
    }
    if (OWNERS.size === 0) {
        CSS.highlights.delete('p-data-grid-search');
        CSS.highlights.delete('p-data-grid-search-current');
        return;
    }
    CSS.highlights.set('p-data-grid-search', match);
    CSS.highlights.set('p-data-grid-search-current', current);
}

export class DataGridSearchHighlight {
    #signature = '';

    constructor(
        private readonly root: DataGridRootBase,
        private readonly host: HTMLElement
    ) {}

    /** Draws the ranges of the cells on screen again. Cheap when no search runs. */
    update(): void {
        if (!supported()) return;
        const search = this.root.engine.use('search');
        const state = search?.state();
        if (!search || !state || state.count === 0) {
            if (this.#signature !== '') this.clear();
            return;
        }
        const current = search.current();
        const match: Range[] = [];
        const marked: Range[] = [];
        let signature = `${state.count}:${state.index}`;
        for (const cell of Array.from(this.host.querySelectorAll<HTMLElement>('[data-part="cell"][data-search-match]'))) {
            const row = cell.closest<HTMLElement>('[data-part="row"]');
            const field = cell.getAttribute('data-field');
            if (!row || !field) continue;
            const index = Number(row.getAttribute('data-index'));
            const found = search.matchesAt(index, field);
            if (found.length === 0) continue;
            signature += `|${index}:${field}:${cell.textContent?.length ?? 0}`;
            const isCurrent = cell.hasAttribute('data-search-current');
            for (const item of found) {
                const range = rangeOf(cell, item);
                if (!range) continue;
                if (isCurrent && current && current.start === item.start && current.length === item.length) marked.push(range);
                else match.push(range);
            }
        }
        if (signature === this.#signature && OWNERS.has(this)) {
            // The cells are the same ones and the text did not change: the ranges still point at live nodes unless a cell redrew its text node.
            const own = OWNERS.get(this);
            if (own && [...own.match, ...own.current].every((range) => range.startContainer.isConnected)) return;
        }
        this.#signature = signature;
        OWNERS.set(this, { current: marked, match });
        publish();
    }

    clear(): void {
        this.#signature = '';
        if (OWNERS.delete(this)) publish();
    }

    destroy(): void {
        this.clear();
    }
}

/** The range of a match inside the text a cell shows, which can be split over several text nodes. */
function rangeOf(cell: HTMLElement, match: DataGridSearchMatch): Range | null {
    const walker = cell.ownerDocument.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
    const end = match.start + match.length;
    let offset = 0;
    let first: { node: Text; at: number } | null = null;
    let last: { node: Text; at: number } | null = null;
    for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
        const length = node.data.length;
        if (!first && match.start < offset + length) first = { at: match.start - offset, node };
        if (first && end <= offset + length) {
            last = { at: end - offset, node };
            break;
        }
        offset += length;
    }
    if (!first || !last) return null;
    const range = cell.ownerDocument.createRange();
    range.setStart(first.node, Math.max(0, first.at));
    range.setEnd(last.node, Math.max(0, last.at));
    return range;
}
