import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesServerSideServerTreeDemo } from '../../demos-live/features-server-side-server-tree-demo';

@Component({
    selector: 'dg-server-side-tree-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, DgFeaturesServerSideServerTreeDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                A client tree needs every node in the browser. A server tree asks for the top level, and for the rows under a row only when the user opens it. Each level loads in blocks, so a folder of a hundred thousand files scrolls like any other
                server grid.
            </p>
            <p>Open a folder, then one inside it. Sort by Name or Size: every open level is asked for again, and the folders stay open.</p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-server-tree-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="tree-add-the-tree-plugin-and-haschildrenkey">Add the tree plugin and hasChildrenKey</h3>
            <p>Add <i>treePlugin()</i> next to <i>serverPlugin()</i> and name the field that is truthy on a row with children.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <i>hasChildrenKey</i> is required with a server data source. With the optional <i>childCountKey</i>, an opened row shows one loading row per child at once. The row template is the one a client tree uses: put
                <i>p-data-grid-row-toggle</i> in the cell that shows the hierarchy.
            </p>
            <h3 id="tree-what-the-server-receives">What the server receives</h3>
            <p>Every tree request has <i>parentKeys</i>, the keys of the rows the block is under, outermost first. It is empty for the top level.</p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The answer is <i>&#123; rows, rowCount &#125;</i>, with <i>rowCount</i> the number of rows under that parent. The sort and filters arrive with every request, and the server applies them to that level.</p>
            <h3 id="tree-sort-filter-and-what-stays-open">Sort, filter and what stays open</h3>
            <p>A new sort or filter asks for the top level again, then reopens each open row by key as its parent arrives. <i>expandedKeys</i> binds the open rows, as in a client tree.</p>
            <h3 id="tree-what-a-server-tree-cannot-do">What a server tree cannot do</h3>
            <ul>
                <li><i>expandAll</i> throws. <i>collapseAll</i> works.</li>
                <li><i>expandTo</i> returns false. Set <i>expandedKeys</i> to the path instead.</li>
                <li>A checkbox selects its own row, not the rows under it. Every request carries <i>selection</i>, so the server can read a selected row as its branch.</li>
                <li>Detail rows do not work with a server tree.</li>
                <li>Exporting a server tree throws in every scope.</li>
            </ul>
            <h3 id="tree-details">Details</h3>
            <ul>
                <li>Without <i>childCountKey</i>, one loading row stands in until the first answer brings the count.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgServerSideTreeDoc {
    readonly code1: Code = { html: `<p-data-grid-root dataMode="server" [dataSource]="source" dataKey="id" [plugins]="plugins" ariaLabel="Files">...</p-data-grid-root>` };
    readonly code2: Code = { typescript: `readonly plugins = [serverPlugin(), treePlugin({ hasChildrenKey: 'folder', childCountKey: 'kids' })];` };
    readonly code3: Code = {
        typescript: `readonly source: DataGridDataSource<Entry> = {
    getRows: async ({ start, end, parentKeys, sort, filters, signal }) => {
        const parent = parentKeys?.at(-1) ?? null;
        const response = await fetch(\`/api/files?parent=\${parent ?? ''}&start=\${start}&end=\${end}&sort=\${encodeURIComponent(JSON.stringify(sort))}\`, { signal });

        return response.json();
    }
};`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type DataGridDataSource, type DataGridKey, DataGridParts, DataGridRowToggleIconsUI, DataGridSortIconsUI, serverPlugin, treePlugin } from '@openng/optimus-ui/datagrid';

interface Entry {
    id: string;
    name: string;
    folder: boolean;
    kids: number;
    size: number;
    modified: Date;
}

const ROOTS = 5_000;
const DEPTH = 6;
const WORDS = ['assets', 'billing', 'catalog', 'drafts', 'exports', 'fixtures', 'gateway', 'handlers', 'images', 'jobs', 'keys', 'layouts', 'models', 'notes', 'orders', 'plans', 'queues', 'reports', 'schemas', 'tokens'];
const KINDS = ['ts', 'json', 'md', 'csv', 'png', 'sql'];
const START = Date.UTC(2026, 0, 1);

function mix(text: string, salt: number): number {
    let h = 2166136261 ^ salt;

    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);

    h ^= h >>> 13;

    return Math.imul(h, 0x5bd1e995) >>> 0;
}

function entry(parent: string, index: number, depth: number): Entry {
    const id = parent ? \`\${parent}/\${index}\` : String(index);
    const folder = depth < DEPTH && mix(id, 1) % 3 === 0;
    const word = WORDS[mix(id, 2) % WORDS.length];

    return {
        id,
        name: folder ? \`\${word}-\${index + 1}\` : \`\${word}-\${index + 1}.\${KINDS[mix(id, 3) % KINDS.length]}\`,
        folder,
        kids: folder ? 3 + (mix(id, 4) % 240) : 0,
        size: folder ? 0 : 200 + (mix(id, 5) % 4_000_000),
        modified: new Date(START + (mix(id, 6) % 300) * 86_400_000)
    };
}

function compare(a: unknown, b: unknown): number {
    if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();

    return typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b), 'en', { numeric: true });
}

@Component({
    selector: 'data-grid-server-tree-demo',
    imports: [DataGridRowToggleIconsUI, DataGridSortIconsUI, DataGridParts],
    standalone: true,
    template: \`
        <p-data-grid-root dataMode="server" [dataSource]="source" dataKey="id" [plugins]="plugins" ariaLabel="Files on a server" [blockSize]="100">
            <p-data-grid-table-container [style.height.px]="440">
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="320">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Name</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="size" dataType="number" [width]="140" [valueFormatter]="size">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Size</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="modified" dataType="date" [width]="160" [format]="{ dateStyle: 'medium', timeZone: 'UTC' }">
                                <p-data-grid-sort>
                                    <p-data-grid-thead-title>Modified</p-data-grid-thead-title>
                                    <p-data-grid-sort-icons-ui />
                                </p-data-grid-sort>
                            </p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of source; let row = row">
                            <p-data-grid-cell field="name">
                                @if (!row.loading && item) {
                                    <div class="flex items-center gap-2">
                                        <p-data-grid-row-toggle><p-data-grid-row-toggle-icons-ui /></p-data-grid-row-toggle>
                                        {{ item.name }}
                                    </div>
                                }
                            </p-data-grid-cell>
                            <p-data-grid-cell field="size" />
                            <p-data-grid-cell field="modified" />
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class ServerTreeDemo {
    readonly plugins = [serverPlugin(), treePlugin({ hasChildrenKey: 'folder', childCountKey: 'kids' })];
    private readonly listed = new Map<string, Entry[]>();
    readonly source: DataGridDataSource<Entry> = {
        getRows: (request) => {
            const path = (request.parentKeys ?? []) as readonly DataGridKey[];
            const parent = path.length ? String(path[path.length - 1]) : '';
            const sort = request.sort[0];
            const cacheKey = \`\${parent}|\${sort?.field ?? ''}|\${sort?.order ?? 0}\`;
            let rows = this.listed.get(cacheKey);

            if (!rows) {
                const count = parent ? entry(parent.slice(0, Math.max(0, parent.lastIndexOf('/'))), Number(parent.slice(parent.lastIndexOf('/') + 1)), path.length - 1).kids : ROOTS;

                rows = Array.from({ length: count }, (_, index) => entry(parent, index, path.length));

                if (sort) rows.sort((a, b) => sort.order * compare(a[sort.field as keyof Entry], b[sort.field as keyof Entry]));

                if (this.listed.size > 40) this.listed.clear();

                this.listed.set(cacheKey, rows);
            }

            const all = rows;

            return new Promise((resolve) => setTimeout(() => resolve({ rows: all.slice(request.start, request.end), rowCount: all.length }), 120 + (mix(cacheKey, request.start) % 180)));
        }
    };

    readonly size = (value: unknown): string => {
        const bytes = Number(value);

        return bytes === 0 ? '' : bytes < 1024 ? \`\${bytes} B\` : bytes < 1_048_576 ? \`\${(bytes / 1024).toFixed(1)} KB\` : \`\${(bytes / 1_048_576).toFixed(1)} MB\`;
    };
}`
    };
}
