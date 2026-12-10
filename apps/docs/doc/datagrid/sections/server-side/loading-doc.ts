import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesServerSideLoadingDemo } from '../../demos-live/features-server-side-loading-demo';

@Component({
    selector: 'dg-server-side-loading-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesServerSideLoadingDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                While a block is on its way, the grid draws placeholder rows and marks itself busy for assistive technology. This page shows how to restyle them and what happens when a request fails. Scroll fast in the
                <a [routerLink]="'/datagrid/server-side'" fragment="overview" class="doc-link">server-side demo</a> and tick Make requests fail.
            </p>
            <h3 id="loading-loading-rows">Loading rows</h3>
            <p>
                In the row template, <i>loading</i> is set for a row whose block has not arrived, and <i>item</i> is an empty object. Use <i>&#64;if (!loading)</i> for anything that needs a field. The default style shows a bar in each cell. Set
                <i>--p-data-grid-skeleton-background</i> to change the bar's color.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>loadStart</i> and <i>loadEnd</i> on the root report when requests begin and when none are left, for a custom spinner.</p>
            <h3 id="loading-a-grid-that-loads-all-its-data-at-once">A grid that loads all its data at once</h3>
            <p>
                A grid with <i>dataMode="client"</i> that fetches everything in one request has no blocks. Use <i>[loading]</i> with a <i>p-data-grid-loading</i> part to cover the rows, or give it placeholder rows with a skeleton in their cells.
                Choose each in the demo and press Reload.
            </p>
        </app-docsectiontext>
        <div class="card">
            <data-grid-loading-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="loading-error-state">Error state</h3>
            <p>Put <i>p-data-grid-error</i> inside the table container. It stays hidden until a block the view needs has failed, then covers the rows with a message and a button that asks again.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                For custom content, write a <i>pDataGridErrorDef</i> template. It receives the <i>error</i> the source rejected with (typed <i>unknown</i>, so narrow it or read it through <i>$any</i>), the <i>block</i> that failed and <i>retry</i>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Change the two texts with the <i>loadFailed</i> and <i>retry</i> labels.</p>
            <h3 id="loading-details">Details</h3>
            <ul>
                <li><i>p-data-grid-row</i> has <i>data-loading</i> and <i>aria-busy="true"</i> while its block is on its way.</li>
                <li>The header stays usable while the error shows.</li>
                <li>The error goes away when the block is requested again.</li>
                <li>The part also works for <i>dataMode="infinite"</i>.</li>
                <li>The grid announces <i>loadFailed</i> once, and focus returns to the grid after the button.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgServerSideLoadingDoc {
    readonly code1: Code = {
        html: `<p-data-grid-row *pDataGridRowDef="let item of rows; let row = row">
    <p-data-grid-cell field="name"> @if (!row.loading) { {{ item.name.toUpperCase() }} } </p-data-grid-cell>
</p-data-grid-row>`
    };
    readonly code2: Code = {
        html: `<p-data-grid-table-container>
    <p-data-grid-table>...</p-data-grid-table>
    <p-data-grid-error />
</p-data-grid-table-container>`
    };
    readonly code3: Code = {
        html: `<p-data-grid-error>
    <ng-template pDataGridErrorDef let-error="error" let-retry="retry">
        <strong>{{ $any(error).message }}</strong>
        <button type="button" (click)="retry()">Try again</button>
    </ng-template>
</p-data-grid-error>`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { ProgressSpinner } from '@openng/optimus-ui/progressspinner';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Skeleton } from '@openng/optimus-ui/skeleton';
import { createProducts, type Product } from '../data/products';

type Placeholder = 'overlay' | 'skeleton';
type Row = Product | { id: number; pending: true };

const PENDING: Row[] = Array.from({ length: 8 }, (_, i) => ({ id: -1 - i, pending: true as const }));

@Component({
    selector: 'data-grid-loading-demo',
    imports: [DataGridParts, FormsModule, ButtonDirective, ProgressSpinner, SelectButton, Skeleton],
    standalone: true,
    template: \`
        <div class="flex flex-wrap items-center gap-3 mb-3">
            <span id="loading-placeholder">While loading show</span>
            <p-selectbutton
                class="[--p-togglebutton-color:light-dark(var(--p-surface-600),var(--p-surface-300))]"
                [options]="placeholders"
                optionLabel="label"
                optionValue="value"
                [allowEmpty]="false"
                [(ngModel)]="placeholder"
                ariaLabelledBy="loading-placeholder"
            />
            <button pButton type="button" severity="secondary" [outlined]="true" [disabled]="loading()" (click)="reload()">Reload</button>
        </div>
        <p-data-grid-root [data]="shown()" dataKey="id" ariaLabel="Products, reloaded on demand" [loading]="loading() && placeholder() === 'overlay'" [attr.aria-busy]="loading()">
            <p-data-grid-table-container [style.height.px]="360">
                <p-data-grid-loading>
                    <p-progressspinner strokeWidth="4" [style]="{ width: '2.5rem', height: '2.5rem' }" ariaLabel="Loading products" />
                </p-data-grid-loading>
                <p-data-grid-table>
                    <p-data-grid-thead>
                        <p-data-grid-thead-row>
                            <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="200"><p-data-grid-thead-title>Name</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="category" [flex]="1" [minWidth]="140"><p-data-grid-thead-title>Category</p-data-grid-thead-title></p-data-grid-thead-cell>
                            <p-data-grid-thead-cell field="price" dataType="number" [width]="130"><p-data-grid-thead-title>Price</p-data-grid-thead-title></p-data-grid-thead-cell>
                        </p-data-grid-thead-row>
                    </p-data-grid-thead>
                    <p-data-grid-tbody>
                        <p-data-grid-row *pDataGridRowDef="let item of shown()">
                            @for (field of fields; track field) {
                                <p-data-grid-cell [field]="field">
                                    @if (isPending(item)) {
                                        <p-skeleton height="0.875rem" width="60%" />
                                    } @else {
                                        {{ item[field] }}
                                    }
                                </p-data-grid-cell>
                            }
                        </p-data-grid-row>
                    </p-data-grid-tbody>
                </p-data-grid-table>
            </p-data-grid-table-container>
        </p-data-grid-root>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class LoadingDemo {
    readonly fields = ['name', 'category', 'price'] as const;
    readonly placeholders: { label: string; value: Placeholder }[] = [
        { label: 'A spinner over the rows', value: 'overlay' },
        { label: 'Skeleton rows', value: 'skeleton' }
    ];
    readonly placeholder = signal<Placeholder>('overlay');
    readonly loading = signal(false);
    readonly rows = signal<Product[]>(createProducts(40));
    readonly shown = computed<Row[]>(() => (this.loading() && this.placeholder() === 'skeleton' ? PENDING : this.rows()));
    private seed = 1;
    private timer: ReturnType<typeof setTimeout> | undefined;

    constructor() {
        inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
    }

    isPending(row: Row): row is { id: number; pending: true } {
        return 'pending' in row;
    }

    reload(): void {
        this.loading.set(true);
        this.timer = setTimeout(() => {
            this.rows.set(createProducts(40, ++this.seed));
            this.loading.set(false);
        }, 1200);
    }
}`
    };
}
