import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-data-export-interchange-xlsx-data-workbook-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The optional <i>&#64;openng/optimus-ui/gantt</i> entry exports <i>importGanttXlsx</i> and <i>exportGanttXlsx</i>. Export defaults to <i>primeui-gantt-data-1</i>. Import requires that profile explicitly. This is a data workbook, with
                21 required sheets, including empty tables:
            </p>
            <p>
                Projects, Tasks, Dependencies, Calendars, Workweeks, Exceptions, Resources, Capacities, Assignments, Contours, Actuals, Segments, Baselines, BaselineTasks, BaselineAssignments, BaselineCalendars, Rates, Costs, CostPeriods,
                ExternalIds, and Timephased.
            </p>
            <p>
                Each sheet starts with the profile ID, native schema <i>1.0</i>, and sheet name. Projects also carries document metadata. The second row names <i>scope</i>, <i>id</i>, and <i>json</i>. Every data row includes its qualified native
                scope and canonical JSON record. Literal string cells preserve exact decimals and typed IDs without spreadsheet number coercion.
            </p>
            <p>
                Work and units contours, protected actual periods, material periods, baseline captures, costs with their recorded provenance, and supported MSPDI series retain their data meaning. Scenarios, versions, leveling decisions, unknown
                extensions, and structured custom objects require native JSON and produce explicit losses. XLSX does not contain a graphical editable Gantt schedule. Formulas, macros, and external relationships reject. A canonical JSON cell that
                exceeds Excel's 32,767-character capacity fails with an actionable native-JSON recommendation; values are never truncated. Excel's 1,048,576 physical-row capacity is also enforced independently of configured resource bounds.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesDataExportInterchangeXlsxDataWorkbookDoc {}
