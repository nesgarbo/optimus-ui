import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-pivot-texts-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Pass new texts in the root's <i>localeText</i>. A template with <i>&#123;field&#125;</i> or <i>&#123;value&#125;</i> keeps its placeholder.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The panel and headers read these keys: <i>pivotPanel</i>, <i>pivotMode</i>, <i>pivotFields</i>, <i>pivotRows</i>, <i>pivotColumns</i>, <i>pivotValues</i>, <i>pivotPlacement</i>, <i>pivotUnused</i>, <i>pivotMoveUp</i>,
                <i>pivotMoveDown</i>, <i>pivotRemove</i>, <i>pivotAggregationOf</i>, <i>pivotFieldMoved</i>, <i>pivotFieldRemoved</i>, <i>pivotValueHeader</i> (<i>&#123;value&#125; (&#123;aggregation&#125;)</i>), <i>pivotGroupColumn</i>,
                <i>pivotBlank</i>, <i>pivotHeaderSeparator</i>, <i>pivotAggregations</i> and <i>total</i>. See <a [routerLink]="'/datagrid/internationalization'" fragment="locale-text" class="doc-link">Texts and translations</a>.
            </p>
            <p>A generated header shows a short text such as "Q1". Its accessible name is the whole path, "2026, Q1, Revenue (Sum)", joined with <i>pivotHeaderSeparator</i>.</p>
            <p>The panel mirrors on a right to left page, and the row group column sticks to the start edge. See <a [routerLink]="'/datagrid/internationalization'" fragment="rtl" class="doc-link">Right to left</a>.</p>
        </app-docsectiontext>
    `
})
export class DgPivotTextsDoc {
    readonly code1: Code = { html: `<p-data-grid-root [data]="sales" dataKey="id" [localeText]="{ pivotMode: 'Pivot table', pivotValueHeader: '{aggregation} of {value}' }">...</p-data-grid-root>` };
}
