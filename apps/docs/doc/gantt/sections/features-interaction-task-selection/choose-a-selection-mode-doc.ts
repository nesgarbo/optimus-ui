import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { code as l1Code } from '../../listings/virtualization-demo-03cf6f';
import { code as l2Code } from '../../listings/gantt-demo-status-0f73c5';
import { code as l3Code } from '../../listings/gantt-demo-popover-bb1874';
import { code as l4Code } from '../../listings/gantt-demo-controls-c21ddf';
import { code as l5Code } from '../../listings/gantt-demo-control-row-aceac7';
import { code as l6Code } from '../../listings/gantt-scenario-layout-d95ad5';
import { VirtualizationDemo } from '../../demos/features-interaction-task-selection-virtualization-demo';

@Component({
    selector: 'gantt-features-interaction-task-selection-choose-a-selection-mode-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, VirtualizationDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p><i>selectionMode</i> sets which Grid and Timeline gestures may change the selection. It does not restrict <i>[(selection)]</i> or <i>actions.select()</i>.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Mode</th>
                            <th>Gestures</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>'single'</i></td>
                            <td>Default. A click, Enter, or Space selects one task and fires <i>taskClick</i>. Escape clears the selection.</td>
                        </tr>
                        <tr>
                            <td><i>'multiple'</i></td>
                            <td>Adds Ctrl or Cmd+click, Shift+click, Space, Shift+Up or Shift+Down, and Ctrl or Cmd+A. Escape clears.</td>
                        </tr>
                        <tr>
                            <td><i>'none'</i></td>
                            <td>Clicks and keys fire <i>taskClick</i> only. The selection changes only through your bindings and <i>actions.select()</i>.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>In <i>multiple</i> mode:</p>
            <ul>
                <li><strong>Ctrl or Cmd+click</strong> adds a task to the end of the selection, or removes it. On a Mac, use Cmd, because macOS turns Ctrl+click into a context click.</li>
                <li>
                    <strong>Shift+click</strong> selects the rows from the anchor to the clicked task, in row order. The anchor is the last task you clicked, toggled, or activated. When your application replaces the selection, the anchor becomes its
                    last entry.
                </li>
                <li><strong>Space</strong> toggles the focused task without firing <i>taskClick</i>. Enter still selects one task and activates it.</li>
                <li><strong>Shift+Up or Shift+Down</strong> moves focus and extends the range from the anchor.</li>
                <li><strong>Ctrl or Cmd+A</strong> selects every row in the current row list.</li>
            </ul>
            <p>Click a delivery, then Shift+click or Ctrl/Cmd+click another one in either pane and watch the count below the chart. <strong>Select all</strong> in the controls selects all 2,000 tasks through <i>actions.select()</i>.</p>
        </app-docsectiontext>
        <div class="card">
            <virtualization-demo />
        </div>
        <p class="doc-section-file"><strong>VirtualizationDemo.ts</strong></p>
        <app-code [code]="l1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoStatus.ts</strong></p>
        <app-code [code]="l2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoPopover.ts</strong></p>
        <app-code [code]="l3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoControls.ts</strong></p>
        <app-code [code]="l4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttDemoControlRow.ts</strong></p>
        <app-code [code]="l5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <p class="doc-section-file"><strong>GanttScenarioLayout.ts</strong></p>
        <app-code [code]="l6" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The <strong>Select all</strong> control in this example supplies task references from the full plan, which can include unmounted rows.</p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesInteractionTaskSelectionChooseASelectionModeDoc {
    readonly code1: Code = {
        html: `<p-gantt-root [value]="model" projectId="delivery" selectionMode="multiple" [(selection)]="selection">
    <p-gantt-workspace><p-gantt-grid /><p-gantt-timeline /></p-gantt-workspace>
</p-gantt-root>`
    };
    readonly l1: Code = l1Code;
    readonly l2: Code = l2Code;
    readonly l3: Code = l3Code;
    readonly l4: Code = l4Code;
    readonly l5: Code = l5Code;
    readonly l6: Code = l6Code;
}
