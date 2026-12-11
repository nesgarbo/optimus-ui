import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-data-export-interchange-map-a-csv-table-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Main exports <i>importGanttCsv</i> and <i>exportGanttCsv</i>. Select a native <i>table</i> and explicit typed <i>columns</i>. Import mapping supplies a complete base <i>model</i> for project scope, referenced records, and unit
                conversions; the candidate replaces only the selected table.
            </p>
            <p>
                Each column declares <i>source</i>, native <i>field</i>, and <i>type</i>. Types are <i>text</i>, <i>integer</i>, <i>decimal</i>, <i>boolean</i>, <i>quantity</i>, <i>instant</i>, <i>date</i>, and <i>json</i>. Quantity columns require
                <i>unit</i>. Instant columns require <i>dateConvention: 'instant' | 'project-local'</i>; project-local values require <i>sourceZone</i>. Nested native fields use dot paths, such as <i>actuals.remainingDuration</i> or
                <i>data.site:score</i>.
            </p>
            <p>
                UTF-8 output uses decimal dots, CRLF records, a header, comma delimiters by default, standard quoting, and UTC instants. An explicit one-character delimiter is supported. <i>formulaPolicy</i> is required for import and defaults to
                <i>escape</i> for export. <i>reject</i> fails on formula-like text; <i>raw</i> is explicit. Typed negative numeric values remain numeric. Unselected record fields produce export losses, so CSV never implies complete-document
                preservation.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesDataExportInterchangeMapACsvTableDoc {}
