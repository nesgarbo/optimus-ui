import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-api-root-bindings-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Provide exactly one of <i>value</i> or <i>store</i>, plus required <i>projectId</i>. For a managed <i>value</i>, <i>useWorker</i> defaults to true. Root also accepts <i>readOnly</i>, <i>historyShortcuts</i>, <i>authoringShortcuts</i>,
                <i>selection</i>, <i>selectionMode</i>, <i>expanded</i>, <i>view</i>, <i>projection</i>, <i>locale</i>, <i>displayZone</i>, <i>referenceInstant</i>, <i>direction</i>, <i>timeDirection</i>, <i>virtualization</i>, <i>overscan</i>,
                <i>columns</i>, <i>baselineIds</i>, <i>rowHeight</i>, <i>taskbarShell</i>, <i>text</i>, and <i>showDefaultDiagnostics</i>.
            </p>
            <p>
                <i>readOnly</i> defaults to false. Locale defaults to <i>en-US</i>, direction to <i>ltr</i>, time direction to <i>forward</i>, and view to <i>tasks</i>. The default row height is 36 pixels. Row, time-cell, and column virtualization
                default to enabled. Bound selection, expansion, view, and projection use their corresponding change outputs for host feedback. Explicit empty lists and zero overscan differ from omission.
            </p>
            <p>
                <i>referenceInstant</i> accepts <i>GanttInstant | null | undefined</i>. Gantt trims the string and accepts an explicit-offset RFC 3339 instant with up to three fractional digits. Blank, invalid, date-only, offset-free, and non-string
                values use the live clock, as do <i>null</i> and omission. The marker and line share a timed position in the half-open axis. The accessible date uses <i>locale</i> and <i>displayZone</i>, which defaults to the project zone and then
                UTC. Updating the reference preserves the current viewport, zoom, selection, and focus. It changes only the marker.
            </p>
            <p>
                With a pinned value, the marker can render on the server as soon as the axis is available. An unset marker first appears after the browser renders and samples the clock. The live clock refreshes every 60 seconds and stops when the
                reference is pinned or the owner is destroyed.
            </p>
            <p>
                <i>selectionMode</i> takes a <i>GanttSelectionMode</i>: <i>'none'</i>, <i>'single'</i>, or <i>'multiple'</i>. It defaults to <i>'single'</i>, where a click, Enter, or Space selects one task. <i>'multiple'</i> adds Ctrl or Cmd+click,
                Shift+click, Space to toggle, Shift+Up or Shift+Down, and Ctrl or Cmd+A. <i>'none'</i> leaves the selection to your bindings. The mode limits gestures only, so <i>selection</i> and <i>actions.select()</i> still accept any list of
                valid references. See <a [routerLink]="'/gantt/features/interaction/task-selection'" fragment="choose-a-selection-mode" class="doc-link">Select tasks</a>.
            </p>
            <p>
                <i>historyShortcuts</i> defaults to <i>true</i>. Bind <i>[historyShortcuts]="false"</i> to turn off the <a [routerLink]="'/gantt/features/scheduling/history'" fragment="use-the-keyboard" class="doc-link">Undo and Redo shortcuts</a> in
                the Grid, Timeline, and Toolbar.
            </p>
            <p>
                <i>authoringShortcuts</i> defaults to <i>true</i>. It turns on the <a [routerLink]="'/gantt/reference/keyboard'" fragment="insert-delete-and-move-rows" class="doc-link">row action keys</a> on Grid cells, Insert or Ctrl/Cmd+Enter,
                Delete or Backspace, and Alt+Shift+Left or Right, while the Gantt is editable. It never enables them in a read-only Gantt. Bind <i>[authoringShortcuts]="false"</i> to leave these keys to your application.
            </p>
            <p>
                <i>GanttColumn</i> configures the displayed value, header, width, and locking. Columns render at their declared <i>width</i> (default 160 px) and never below <i>minWidth</i> (default 0). The last visible column stretches to fill the
                remaining grid width; no other column changes width. When the columns are wider than the grid pane, the grid scrolls horizontally. Use the task editor to change a record. Press <strong>F2</strong> from a task cell to open the editor.
            </p>
            <p><i>taskbarShell</i> defaults to <i>'default'</i>. Use <i>'none'</i> to supply the visible shape of matching task bars. See <a [routerLink]="'/gantt/features/customization/taskbar-templates'" class="doc-link">Task bar templates</a>.</p>
            <p>
                Omit the workspace <i>gridWidth</i>, or set it to <i>undefined</i>, to auto-fit: the grid pane takes the widest run of complete columns that fits in half the workspace when a timeline is present, or in the whole workspace otherwise. A
                positive finite <i>gridWidth</i> is used exactly. After the user drags the splitter or resizes a column, the pane keeps its width until <i>gridWidth</i> changes. Grid accepts <i>label</i>. Timeline accepts <i>label</i>, <i>scale</i>,
                and <i>cellWidth</i>, which defaults to 112 pixels.
            </p>
            <p>
                Bind Editor's <i>task</i> to open a specific task, or leave it <i>null</i> to follow the root's editor session. The Editor region gets its accessible name from the root's <i>text.editTask</i>. ResourcePanel and Histogram are available
                from <i>/resources</i>.
            </p>
            <p>
                Bind <i>[text]</i> with a <i>GanttTextOverrides</i> object to translate native labels, including the default grid headings, or to format whole phrases. Omitted keys use English defaults. See
                <a [routerLink]="'/gantt/features/internationalization/locale'" class="doc-link">Locale and interface text</a>.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferenceApiRootBindingsDoc {}
