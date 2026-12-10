import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgExamplesOrgEngineeringOrgDemo } from '../../demos/examples-org-engineering-org-demo';

@Component({
    selector: 'dg-examples-engineering-org-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgExamplesOrgEngineeringOrgDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-engineering-org-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="engineering-org-try-it">Try it</h3>
            <ol>
                <li>Collapse a department; its row still shows its headcount and budget.</li>
                <li>Expand or collapse a branch with its chevron, with Left and Right, or with Expand all and Collapse all.</li>
                <li>Search by name, role or city; matching people stay under their team and department.</li>
            </ol>
            <h3 id="engineering-org-how-it-is-built">How it is built</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/tree'" fragment="overview" class="doc-link">Tree</a> for the reporting structure.</li>
                <li><a [routerLink]="'/datagrid/tree'" fragment="sort-filter" class="doc-link">Tree sort and filter</a> for the search.</li>
                <li><a [routerLink]="'/datagrid/more'" fragment="charts" class="doc-link">Charts</a> for the velocity column.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExamplesEngineeringOrgDoc {
    readonly demo0: Code = {
        typescript: `import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts, DataGridRowToggleIconsUI, DataGridSortIconsUI, treePlugin } from '@openng/optimus-ui/datagrid';
import { ChartAccessibility, ChartBar, ChartSvg, ChartTooltip, ChartTooltipDef } from '@openng/optimus-ui/charts';
import { byIndex, byValue, SeriesLabelPipe, SeriesPipe } from '../data/series';
import { Avatar } from '@openng/optimus-ui/avatar';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { IconField } from '@openng/optimus-ui/iconfield';
import { InputIcon } from '@openng/optimus-ui/inputicon';
import { InputText } from '@openng/optimus-ui/inputtext';
import { Tag } from '@openng/optimus-ui/tag';
import { createOrg, type Presence } from '../data/org';

const PRESENCE: Record<Presence, 'success' | 'info' | 'warn' | 'secondary'> = { Online: 'success', 'In a meeting': 'info', Away: 'warn', Off: 'secondary' };
const initials = (name: string) =>
    name
        .split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2);

@Component({
    selector: 'data-grid-engineering-org-demo',
    imports: [
        ChartAccessibility,
        ChartBar,
        ChartSvg,
        ChartTooltip,
        ChartTooltipDef,
        SeriesLabelPipe,
        SeriesPipe,
        DataGridParts,
        DataGridSortIconsUI,
        DataGridRowToggleIconsUI,
        FormsModule,
        CurrencyPipe,
        Avatar,
        ButtonDirective,
        IconField,
        InputIcon,
        InputText,
        Tag
    ],
    standalone: true,
    template: \`
        <div class="org">
            <header class="bar">
                <div class="title">
                    <h3>Engineering Organization</h3>
                    <span class="sub">{{ people }} people in {{ teams }} teams and four departments</span>
                </div>
                <div class="tools">
                    <p-iconfield>
                        <p-inputicon><i class="pi pi-search" aria-hidden="true"></i></p-inputicon>
                        <input pInputText pSize="small" type="search" placeholder="Find a person or team" aria-label="Find a person or team" [ngModel]="search()" (ngModelChange)="search.set($event)" />
                    </p-iconfield>
                    <button pButton type="button" size="small" severity="secondary" [outlined]="true" (click)="grid.expandAllRows()"><i class="pi pi-chevron-down" aria-hidden="true"></i>Expand all</button>
                    <button pButton type="button" size="small" severity="secondary" [outlined]="true" (click)="grid.collapseAllRows()"><i class="pi pi-chevron-right p-data-grid-icon-flip" aria-hidden="true"></i>Collapse all</button>
                </div>
            </header>
            <p-data-grid-root
                #grid="pDataGrid"
                [data]="rows"
                dataKey="id"
                [plugins]="plugins"
                ariaLabel="Engineering organization by department and team"
                [globalFilter]="search()"
                [globalFilterFields]="['name', 'role', 'location']"
                [rowHeight]="48"
                [rowHover]="true"
            >
                <p-data-grid-table-container [style.height]="'var(--demo-grid-height, 520px)'">
                    <p-data-grid-table>
                        <p-data-grid-thead>
                            <p-data-grid-thead-row>
                                <p-data-grid-thead-cell field="name" [flex]="2" [minWidth]="wide() ? 260 : 180" frozen="start">
                                    <p-data-grid-sort><p-data-grid-thead-title>Name</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="presence" [width]="130"><p-data-grid-thead-title>Status</p-data-grid-thead-title></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="location" [width]="130">
                                    <p-data-grid-sort><p-data-grid-thead-title>Location</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="velocity" [width]="170"><p-data-grid-thead-title>Velocity, 12 weeks</p-data-grid-thead-title></p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="headcount" dataType="number" [width]="110">
                                    <p-data-grid-sort><p-data-grid-thead-title>People</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="budget" dataType="number" [flex]="1" [minWidth]="140">
                                    <p-data-grid-sort><p-data-grid-thead-title>Budget</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                </p-data-grid-thead-cell>
                            </p-data-grid-thead-row>
                        </p-data-grid-thead>
                        <p-data-grid-tbody>
                            <p-data-grid-row *pDataGridRowDef="let item of rows">
                                <p-data-grid-cell field="name">
                                    <span class="who">
                                        <p-data-grid-row-toggle><p-data-grid-row-toggle-icons-ui /></p-data-grid-row-toggle>
                                        @if (item.kind === 'person') {
                                            <p-avatar [label]="initials(item.name)" shape="circle" class="person" />
                                        } @else {
                                            <p-avatar [label]="initials(item.name)" shape="square" [class]="item.kind" />
                                        }
                                        <span class="names">
                                            <b>{{ item.name }}</b>
                                            <span>{{ item.role }}</span>
                                        </span>
                                    </span>
                                </p-data-grid-cell>
                                <p-data-grid-cell field="presence">
                                    @if (item.presence) {
                                        <p-tag [value]="item.presence" [severity]="presence[item.presence]" />
                                    }
                                </p-data-grid-cell>
                                <p-data-grid-cell field="location">
                                    @if (item.location) {
                                        <span class="place"><i class="pi pi-map-marker" aria-hidden="true"></i>{{ item.location }}</span>
                                    }
                                </p-data-grid-cell>
                                <p-data-grid-cell field="velocity">
                                    <p-chart-svg class="spark" role="img" [attr.aria-label]="item.velocity | seriesLabel: item.name + ' velocity'" [height]="28" [animation]="false">
                                        <p-chart-accessibility [enabled]="false" />
                                        <p-chart-bar [data]="item.velocity | series" [categoryXField]="byIndex" [valueYField]="byValue" [categoryGap]="0.2" />
                                        <p-chart-tooltip [offsetY]="-6">
                                            <ng-template pChartTooltipDef let-ctx>
                                                <span class="reading">{{ ctx.value }} points</span>
                                            </ng-template>
                                        </p-chart-tooltip>
                                    </p-chart-svg>
                                </p-data-grid-cell>
                                <p-data-grid-cell field="headcount" />
                                <p-data-grid-cell field="budget">
                                    <span class="num">{{ item.budget | currency: 'USD' : 'symbol' : '1.0-0' }}</span>
                                </p-data-grid-cell>
                            </p-data-grid-row>
                        </p-data-grid-tbody>
                    </p-data-grid-table>
                </p-data-grid-table-container>
            </p-data-grid-root>
        </div>
    \`,
    styles: \`
        .reading {
            display: block;
            padding: 0.125rem 0.5rem;
            border: 1px solid var(--p-content-border-color);
            border-radius: 6px;
            font-size: 0.75rem;
            font-weight: 500;
            line-height: 1rem;
            font-variant-numeric: tabular-nums;
            white-space: nowrap;
            color: var(--p-text-color);
            background: var(--p-content-background);
            pointer-events: none;
        }
        .spark {
            display: flex;
            align-items: center;
        }
        .org {
            display: flex;
            flex-direction: column;
            gap: 0.5rem;
        }
        .bar {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 1rem;
        }
        .title h3 {
            margin: 0;
            font-size: 1rem;
            font-weight: 500;
            color: var(--p-text-color);
        }
        .sub {
            font-size: 0.8125rem;
            color: var(--p-text-muted-color);
        }
        .tools {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.5rem;
        }
        .who {
            display: inline-flex;
            align-items: center;
            gap: 0.5rem;
            min-inline-size: 0;
        }
        .names {
            display: flex;
            flex-direction: column;
            line-height: 1.25;
            min-inline-size: 0;
        }
        .names span {
            font-size: 0.8125rem;
            color: var(--p-text-muted-color);
        }
        .names b {
            font-weight: 500;
        }
        .names b,
        .names span {
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
        p-avatar {
            flex: none;
            font-size: 0.75rem;
            font-weight: 500;
        }
        :host ::ng-deep .p-data-grid-tbody {
            box-shadow: 0 1px 0 var(--p-data-grid-border-color);
        }
        :host {
            --p-tag-font-weight: 500;
        }
        :host ::ng-deep :is(.p-data-grid-thead-cell, .p-data-grid-column-group-cell) {
            font-weight: 500;
            color: var(--p-data-grid-muted-text-color);
        }
        :host ::ng-deep :is(.p-data-grid-group-row, .p-data-grid-footer-row, .p-data-grid-group-footer, .p-data-grid-tfoot) {
            font-weight: 500;
        }
        .place {
            display: inline-flex;
            align-items: center;
            gap: 0.375rem;
            color: var(--p-text-muted-color);
        }
        .place svg {
            inline-size: 0.875rem;
            block-size: 0.875rem;
        }
        .num {
            font-variant-numeric: tabular-nums;
        }
        @media (max-width: 767.98px) {
            .org {
                --p-data-grid-tree-indent: 0.75rem;
            }
            .who p-avatar {
                display: none;
            }
        }
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class EngineeringOrgDemo {
    readonly plugins = [treePlugin({ parentKey: 'parent', defaultExpandedDepth: 2 })];
    readonly byIndex = byIndex;
    readonly byValue = byValue;

    readonly rows = createOrg();
    readonly presence = PRESENCE;
    readonly initials = initials;
    readonly search = signal('');
    readonly people = this.rows.filter((row) => row.kind === 'person').length;
    readonly teams = this.rows.filter((row) => row.kind === 'team').length;
    readonly wide = signal(true);

    constructor() {
        const query = typeof window === 'undefined' ? null : window.matchMedia('(min-width: 768px)');

        if (!query) return;

        const update = () => this.wide.set(query.matches);

        update();
        query.addEventListener('change', update);
        inject(DestroyRef).onDestroy(() => query.removeEventListener('change', update));
    }
}`
    };
}
