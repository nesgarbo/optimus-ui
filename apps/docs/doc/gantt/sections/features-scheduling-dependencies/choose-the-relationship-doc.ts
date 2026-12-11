import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-features-scheduling-dependencies-choose-the-relationship-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Type</th>
                            <th>Predecessor endpoint</th>
                            <th>Successor endpoint</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>FS</td>
                            <td>Finish</td>
                            <td>Start</td>
                        </tr>
                        <tr>
                            <td>SS</td>
                            <td>Start</td>
                            <td>Start</td>
                        </tr>
                        <tr>
                            <td>FF</td>
                            <td>Finish</td>
                            <td>Finish</td>
                        </tr>
                        <tr>
                            <td>SF</td>
                            <td>Start</td>
                            <td>Finish</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>A <i>GanttDependencyRecord</i> uses project-qualified <i>from</i> and <i>to</i> references. Its <i>projectId</i> is the successor's project. Use one active project for scheduling.</p>
            <p>
                Set <i>type</i> to <i>'FS'</i>, <i>'SS'</i>, <i>'FF'</i>, or <i>'SF'</i>. Translate raw dependency codes using the source format before creating a Gantt record. For example, code 0 means finish-to-finish in Microsoft Project XML and
                finish-to-start in the default DHTMLX link configuration.
                <a href="https://learn.microsoft.com/en-us/office-project/xml-data-interchange/type-element-multiple-parents?view=project-client-2016" target="_blank" rel="noopener noreferrer" class="doc-link">Microsoft Project link types</a> ·
                <a href="https://docs.dhtmlx.com/gantt/api/config/links/" target="_blank" rel="noopener noreferrer" class="doc-link">DHTMLX link types</a>
            </p>
            <p>The <i>lag</i> can be a signed duration or a ratio of the predecessor's working duration. A negative sign or ratio represents lead. For a working lag, select the predecessor, successor, project, or a named calendar.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
    `
})
export class GanttFeaturesSchedulingDependenciesChooseTheRelationshipDoc {
    readonly code1: Code = {
        typescript: `import type { GanttLag } from '@openng/optimus-ui/gantt';

const advanceOneWorkingHour: GanttLag = {
    kind: 'duration',
    sign: -1,
    value: { value: 1, unit: 'hour', basis: 'working' },
    calendar: { kind: 'successor' }
};`
    };
}
