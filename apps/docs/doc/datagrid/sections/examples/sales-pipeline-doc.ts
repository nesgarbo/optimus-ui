import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgExamplesPipelineSalesPipelineDemo } from '../../demos/examples-pipeline-sales-pipeline-demo';

@Component({
    selector: 'dg-examples-sales-pipeline-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgExamplesPipelineSalesPipelineDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div class="card">
            <data-grid-sales-pipeline-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h3 id="sales-pipeline-try-it">Try it</h3>
            <ol>
                <li>Switch Group by between region and owner, stage, owner and none; the totals follow.</li>
                <li>Sort any column; deals sort inside their groups.</li>
                <li>Collapse a region with its chevron, or with Left and Right on its row.</li>
            </ol>
            <h3 id="sales-pipeline-how-it-is-built">How it is built</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/grouping'" fragment="overview" class="doc-link">Grouping</a> with <a [routerLink]="'/datagrid/grouping'" fragment="expand" class="doc-link">expand</a> for the regions and owners.</li>
                <li><a [routerLink]="'/datagrid/grouping'" fragment="aggregates" class="doc-link">Aggregates</a> for the totals.</li>
                <li><a [routerLink]="'/datagrid/grouping'" fragment="custom-rows" class="doc-link">Custom group rows</a> for the group row design.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgExamplesSalesPipelineDoc {
    readonly demo0: Code = {
        typescript: `import { CurrencyPipe, DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DataGridParts, DataGridSortIconsUI, groupPlugin } from '@openng/optimus-ui/datagrid';
import { Avatar } from '@openng/optimus-ui/avatar';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { ProgressBar } from '@openng/optimus-ui/progressbar';
import { SelectButton } from '@openng/optimus-ui/selectbutton';
import { Tag } from '@openng/optimus-ui/tag';
import { createDeals, type Stage } from '../data/pipeline';

const STAGE: Record<Stage, 'secondary' | 'info' | 'success'> = { Lead: 'secondary', Qualified: 'secondary', Proposal: 'info', Negotiation: 'info', Won: 'success' };
const GROUPINGS: Record<string, string[]> = { 'Region and owner': ['region', 'owner'], Stage: ['stage'], Owner: ['owner'], None: [] };
const initials = (name: string) =>
    name
        .split(' ')
        .map((part) => part[0])
        .join('')
        .slice(0, 2);

@Component({
    selector: 'data-grid-sales-pipeline-demo',
    imports: [DataGridParts, DataGridSortIconsUI, FormsModule, CurrencyPipe, DatePipe, Avatar, ButtonDirective, ProgressBar, SelectButton, Tag],
    standalone: true,
    template: \`
        <div class="pipeline">
            <header class="bar">
                <div class="title">
                    <h3>Q4 Sales Pipeline</h3>
                    <span class="sub">{{ deals.length }} open deals in four regions</span>
                </div>
                <div class="figures">
                    <div class="figure">
                        <span class="label">Pipeline</span><strong>{{ total() | currency: 'USD' : 'symbol' : '1.0-0' }}</strong>
                    </div>
                    <div class="figure">
                        <span class="label">Weighted</span><strong>{{ weighted() | currency: 'USD' : 'symbol' : '1.0-0' }}</strong>
                    </div>
                    <div class="figure">
                        <span class="label">Won</span><strong>{{ won() }}</strong>
                    </div>
                </div>
            </header>
            <div class="tools">
                <span id="pipeline-group" class="label">Group by</span>
                <p-selectbutton size="small" [options]="groupings" [ngModel]="grouping()" (ngModelChange)="grouping.set($event ?? grouping())" [allowEmpty]="false" ariaLabelledBy="pipeline-group" />
            </div>
            <p-data-grid-root
                [data]="deals"
                dataKey="id"
                [plugins]="plugins"
                ariaLabel="Q4 sales pipeline grouped by region and owner"
                [groupRowsBy]="groupBy()"
                [rowHeight]="44"
                [rowHover]="true"
                [stickyGroupRows]="true"
                [sort]="[{ field: 'amount', order: -1 }]"
            >
                <p-data-grid-table-container [style.height]="'var(--demo-grid-height, 520px)'">
                    <p-data-grid-table>
                        <p-data-grid-thead>
                            <p-data-grid-thead-row>
                                <p-data-grid-thead-cell field="company" [flex]="2" [minWidth]="220">
                                    <p-data-grid-sort><p-data-grid-thead-title>Company</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="owner" [flex]="1" [minWidth]="150">
                                    <p-data-grid-sort><p-data-grid-thead-title>Owner</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="stage" [width]="120">
                                    <p-data-grid-sort><p-data-grid-thead-title>Stage</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="amount" dataType="number" [width]="140" aggregate="sum" [valueFormatter]="money">
                                    <p-data-grid-sort><p-data-grid-thead-title>Amount</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="probability" dataType="number" [width]="140" aggregate="avg" [valueFormatter]="percent">
                                    <p-data-grid-sort><p-data-grid-thead-title>Probability</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="weighted" dataType="number" [width]="140" aggregate="sum" [valueFormatter]="money">
                                    <p-data-grid-sort><p-data-grid-thead-title>Weighted</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                </p-data-grid-thead-cell>
                                <p-data-grid-thead-cell field="close" dataType="date" [width]="100">
                                    <p-data-grid-sort><p-data-grid-thead-title>Close</p-data-grid-thead-title><p-data-grid-sort-icons-ui /></p-data-grid-sort>
                                </p-data-grid-thead-cell>
                            </p-data-grid-thead-row>
                        </p-data-grid-thead>
                        <p-data-grid-tbody>
                            <p-data-grid-row *pDataGridRowDef="let item of deals">
                                <p-data-grid-cell field="company">
                                    <span class="who">
                                        <p-avatar [label]="initials(item.company)" shape="square" size="normal" class="company" /><span class="names">
                                            <b>{{ item.company }}</b>
                                            <span>{{ item.industry }}</span>
                                        </span>
                                    </span>
                                </p-data-grid-cell>
                                <p-data-grid-cell field="owner">
                                    <span class="who"><p-avatar [label]="initials(item.owner)" shape="circle" size="normal" class="owner" />{{ item.owner }}</span>
                                </p-data-grid-cell>
                                <p-data-grid-cell field="stage"><p-tag [value]="item.stage" [severity]="stage[item.stage]" /></p-data-grid-cell>
                                <p-data-grid-cell field="amount" />
                                <p-data-grid-cell field="probability">
                                    <span class="chance">
                                        <p-progressbar [value]="item.probability" [showValue]="false" aria-hidden="true" /><span class="num">{{ item.probability }}%</span>
                                    </span>
                                </p-data-grid-cell>
                                <p-data-grid-cell field="weighted" />
                                <p-data-grid-cell field="close">
                                    <span class="num">{{ item.close | date: 'MMM d' : 'UTC' }}</span>
                                </p-data-grid-cell>
                            </p-data-grid-row>
                            <ng-template pDataGridGroupRowDef let-group="group" let-depth="depth" let-count="count" let-expanded="expanded" let-toggle="toggle">
                                <p-data-grid-group-row>
                                    <span class="group" [style.padding-inline-start.rem]="depth * 1.5">
                                        <button pButton type="button" severity="secondary" [text]="true" [rounded]="true" size="small" tabindex="-1" [attr.aria-label]="(expanded ? 'Collapse ' : 'Expand ') + label(group.value)" (click)="toggle()">
                                            @if (expanded) {
                                                <i class="pi pi-chevron-down" aria-hidden="true"></i>
                                            } @else {
                                                <i class="pi pi-chevron-right p-data-grid-icon-flip" aria-hidden="true"></i>
                                            }
                                        </button>
                                        @if (group.field === 'owner') {
                                            <p-avatar [label]="initials(label(group.value))" shape="circle" class="owner" />
                                        }
                                        <span class="group-value">{{ label(group.value) }}</span>
                                        <span class="group-count">{{ count }}</span>
                                    </span>
                                </p-data-grid-group-row>
                            </ng-template>
                        </p-data-grid-tbody>
                    </p-data-grid-table>
                </p-data-grid-table-container>
            </p-data-grid-root>
        </div>
    \`,
    styles: \`
        :host {
            font-variant-numeric: tabular-nums;
        }

        .pipeline {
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
        .sub,
        .label {
            font-size: 0.8125rem;
            color: var(--p-text-muted-color);
        }
        .figures {
            display: flex;
            flex-wrap: wrap;
            gap: 1rem 1.5rem;
            min-width: 0;
        }
        .figure {
            display: flex;
            flex-direction: column;
            align-items: flex-end;
            font-variant-numeric: tabular-nums;
        }
        .figure strong {
            display: block;
            min-inline-size: 14ch;
            text-align: end;
            font-size: 1rem;
            font-weight: 500;
            color: var(--p-text-color);
        }
        .tools {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 0.75rem;
        }
        .tools p-selectbutton {
            flex-wrap: wrap;
        }
        .who {
            display: inline-flex;
            align-items: center;
            gap: 0.625rem;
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
        .company,
        .owner {
            flex: none;
            font-size: 0.75rem;
            font-weight: 500;
        }
        .names b {
            font-weight: 500;
        }
        .owner {
            --p-avatar-width: 1.75rem;
            --p-avatar-height: 1.75rem;
        }
        .chance {
            display: inline-flex;
            align-items: center;
            gap: 0.5rem;
            inline-size: 100%;
        }
        .chance p-progressbar {
            flex: 1;
            --p-progressbar-height: 0.375rem;
        }
        .num {
            font-variant-numeric: tabular-nums;
        }
        .group {
            display: inline-flex;
            align-items: center;
            gap: 0.5rem;
        }
        .group-value {
            font-weight: 500;
        }
        .group-count {
            font-size: 0.8125rem;
            font-weight: 400;
            font-variant-numeric: tabular-nums;
            color: var(--p-text-muted-color);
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
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class SalesPipelineDemo {
    readonly plugins = [groupPlugin({ defaultExpandedDepth: 2 })];
    readonly deals = createDeals();
    readonly stage = STAGE;
    readonly initials = initials;
    readonly label = (value: unknown) => String(value ?? '');
    readonly groupings = Object.keys(GROUPINGS);
    readonly grouping = signal('Region and owner');
    readonly groupBy = computed(() => GROUPINGS[this.grouping()]);
    readonly total = signal(this.deals.reduce((sum, deal) => sum + deal.amount, 0));
    readonly weighted = signal(this.deals.reduce((sum, deal) => sum + deal.weighted, 0));
    readonly won = signal(this.deals.filter((deal) => deal.stage === 'Won').length);
    readonly money = (value: unknown) => (typeof value === 'number' ? \`$\${Math.round(value).toLocaleString('en-US')}\` : '');
    readonly percent = (value: unknown) => (typeof value === 'number' ? \`\${Math.round(value)}%\` : '');
}`
    };
}
