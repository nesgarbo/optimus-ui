import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-slots-contexts-ownership-rules-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Cell and taskbar templates receive the current accepted task and schedule for the mounted row. Read those values from the payload or the nearest typed token and use the owner's actions for edits. The toolbar receives the complete
                snapshot in its payload. A component that injects <i>GANTT_CONTEXT</i> can read <i>snapshot()</i> for root-level content.
            </p>
            <p><i>GANTT_CONTEXT</i> and the toolbar payload also carry the root's display settings. Use them to format your own content the way the Grid and Timeline do.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Field</th>
                            <th>Template value</th>
                            <th>Injected field</th>
                            <th>Value</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>text</i></td>
                            <td><i>Readonly&lt;GanttText&gt;</i></td>
                            <td><i>text: Signal&lt;Readonly&lt;GanttText&gt;&gt;</i></td>
                            <td>The root <i>text</i> overrides over English.</td>
                        </tr>
                        <tr>
                            <td><i>locale</i></td>
                            <td><i>string</i></td>
                            <td><i>locale: Signal&lt;string&gt;</i></td>
                            <td>The root <i>locale</i>, <i>en-US</i> by default.</td>
                        </tr>
                        <tr>
                            <td><i>displayZone</i></td>
                            <td><i>GanttZone</i></td>
                            <td><i>displayZone: Signal&lt;GanttZone&gt;</i></td>
                            <td>The root <i>displayZone</i>, else the active project's zone, else <i>UTC</i>.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>An invalid <i>locale</i> or <i>displayZone</i> keeps the last valid values and reports the problem through <i>operationError</i>.</p>
            <p>
                A cell's <i>value</i> is the same text the Grid shows for the built-in <i>duration</i> and <i>work</i> columns, such as <i>1.5 days</i> or <i>8 hours</i>. Durations use the project's working day and work uses hours. <i>start</i> and
                <i>finish</i> carry the canonical instant, and custom fields carry their stored value. Read <i>cell.schedule</i> for canonical seconds, or call <i>formatGanttQuantity</i> from <i>&#64;openng/optimus-ui/gantt</i> to format a quantity
                in another unit.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferenceSlotsContextsOwnershipRulesDoc {}
