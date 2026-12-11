import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-reference-api-default-grid-columns-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Import <i>defaultGanttColumns</i> from <i>&#64;openng/optimus-ui/gantt</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                The shared array, its column definitions, and their nested <i>value</i> descriptors are readonly and frozen. Spread the array to append or reorder columns. Reuse the original entries for automatic header translation. A replacement
                object supplies its own literal header. If you copy a column to change its width, supply the translated header in the copy if you need one.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Built-in field and column ID</th>
                            <th>English header</th>
                            <th>Base width</th>
                            <th>Locked</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>name</i></td>
                            <td>Name</td>
                            <td>240 px</td>
                            <td>Yes</td>
                        </tr>
                        <tr>
                            <td><i>start</i></td>
                            <td>Start</td>
                            <td>160 px</td>
                            <td>No</td>
                        </tr>
                        <tr>
                            <td><i>finish</i></td>
                            <td>Finish</td>
                            <td>160 px</td>
                            <td>No</td>
                        </tr>
                        <tr>
                            <td><i>duration</i></td>
                            <td>Duration</td>
                            <td>160 px</td>
                            <td>No</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Omit <i>[columns]</i> to use the four default columns in this order. Pass <i>[]</i> to hide all grid columns. <i>GanttColumn.header</i> remains a required string. An application-defined column keeps the header you supply, even when
                the text equals an English default.
            </p>
            <p>Bind <i>columns</i> to keep Name literal and add a Planned effort column.</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                See <a [routerLink]="'/gantt/features/internationalization/locale'" fragment="add-a-column-and-switch-the-application-locale" class="doc-link">Add a column and switch the application locale</a> for a component that extends these
                defaults.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferenceApiDefaultGridColumnsDoc {
    readonly code1: Code = { typescript: `export declare const defaultGanttColumns: readonly GanttReadonly<GanttColumn>[];` };
    readonly code2: Code = {
        typescript: `import { defaultGanttColumns, type GanttColumn } from '@openng/optimus-ui/gantt';

const columns: readonly GanttColumn[] = [
    ...defaultGanttColumns.map((column) => (column.value.kind === 'builtin' && column.value.field === 'name' ? { ...column, header: 'Name' } : column)),
    {
        id: 'planned-effort',
        header: 'Planned effort',
        width: 160,
        value: { kind: 'builtin', field: 'work' }
    }
];`
    };
}
