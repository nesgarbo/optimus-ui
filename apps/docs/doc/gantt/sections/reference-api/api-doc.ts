import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-api-api-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Use property bindings such as <i>[value]</i> and <i>[projectId]</i> on <i>&lt;p-gantt-root&gt;</i>. Listen to camelCase outputs such as <i>(commit)</i> and <i>(selectionChange)</i>.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Need</th>
                            <th>Start here</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Bindings and defaults</td>
                            <td>Inputs and outputs in the generated tables below</td>
                        </tr>
                        <tr>
                            <td>Event timing and payloads</td>
                            <td><a [routerLink]="'/gantt/reference/events'" class="doc-link">Events</a></td>
                        </tr>
                        <tr>
                            <td>Custom content and scoped actions</td>
                            <td><a [routerLink]="'/gantt/reference/slots-contexts'" class="doc-link">Slots and contexts</a></td>
                        </tr>
                        <tr>
                            <td>Styling and DOM hooks</td>
                            <td><a [routerLink]="'/gantt/reference/theming'" class="doc-link">Theming</a> and <a [routerLink]="'/gantt/reference/data-attributes'" class="doc-link">Data Attributes</a></td>
                        </tr>
                        <tr>
                            <td>Focus and interaction</td>
                            <td><a [routerLink]="'/gantt/reference/accessibility'" class="doc-link">Accessibility</a> and <a [routerLink]="'/gantt/reference/keyboard'" class="doc-link">Keyboard</a></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>The generated tables cover public Angular bindings, notifications, template contexts, methods, and reachable types.</p>
            <h3 id="inputs">Inputs</h3>
            <ul>
                <li>
                    <i>authoringShortcuts</i> (default <i>true</i>): Enables the row action keys on Grid cells while the Gantt is editable: Insert or Ctrl+Enter (Cmd on a Mac) to insert a task, Delete or Backspace to delete, and Alt+Shift+Right or
                    Left to indent or outdent. It never enables them while <i>readOnly</i> is true or authoring is unavailable. Defaults to true.
                </li>
                <li><i>baselineIds</i> (default <i>[]</i>): Selected baseline identities, without a count clamp.</li>
                <li>
                    <i>columns</i> (default <i>Name (240 px, locked), Start (160 px), Finish (160 px), and Duration (160 px).</i>): Grid columns. Omit to use defaultGanttColumns, or pass an empty array to hide all columns. Reused default entries keep
                    automatic header translation. New or copied entries use their own headers.
                </li>
                <li><i>direction</i> (default <i>'ltr'</i>): Layout direction, independent of project scheduling direction.</li>
                <li><i>displayZone</i> (default <i>undefined</i>): Display timezone, defaulting to the selected project's zone.</li>
                <li><i>expanded</i> (default <i>undefined</i>): Expanded summary references. When omitted, summaries expand when they first appear.</li>
                <li><i>historyShortcuts</i> (default <i>true</i>): Enables Undo and Redo shortcuts in the Grid, Timeline, and Toolbar. Defaults to true.</li>
                <li><i>locale</i> (default <i>'en-US'</i>): Locale used for display formatting.</li>
                <li><i>overscan</i> (default <i>&#123;&#125;</i>): Nonnegative safe overscan counts, defaulting to 8/4/2.</li>
                <li><i>projectId</i>: Existing project to display from the complete model.</li>
                <li><i>projection</i> (default <i>&#123; sort: [], groupBy: [], columns: [], search: '' &#125;</i>): Runtime projection, independent of authored scheduling data.</li>
                <li><i>readOnly</i> (default <i>false</i>): Disables authoring while preserving navigation. Defaults to false.</li>
                <li><i>referenceInstant</i> (default <i>undefined</i>): Explicit-offset RFC 3339 instant for the timeline marker. Null, undefined and invalid values use the browser clock after render.</li>
                <li><i>rowHeight</i> (default <i>36</i>): Positive finite row height in pixels or a task-specific resolver.</li>
                <li><i>selection</i> (default <i>[]</i>): Independent view selection, with no authored transaction.</li>
                <li><i>selectionMode</i> (default <i>'single'</i>): Which Grid and Timeline gestures may change the selection. It doesn't restrict <i>selection</i> or <i>actions.select()</i>. Defaults to <i>'single'</i>.</li>
                <li><i>showDefaultDiagnostics</i> (default <i>true</i>): Render persistent default diagnostics unless a diagnostics part is projected.</li>
                <li><i>store</i> (default <i>undefined</i>): Application-provided live store, which remains application-owned.</li>
                <li><i>taskbarShell</i> (default <i>'default'</i>): Default paint for matching taskbar templates. Unmatched bars retain native paint and labels.</li>
                <li><i>text</i> (default <i>&#123;&#125;</i>): Runtime text and formatter overrides, independent of saved model data.</li>
                <li><i>timeDirection</i> (default <i>'forward'</i>): Chronology shown along the timeline.</li>
                <li><i>useWorker</i> (default <i>true</i>): Uses a Worker when an eligible managed value opens. Defaults to true.</li>
                <li><i>value</i> (default <i>undefined</i>): Full canonical model. Exactly one of value or store is required.</li>
                <li><i>view</i> (default <i>'tasks'</i>): Current root view, controlled through viewChange when bound.</li>
                <li><i>virtualization</i> (default <i>&#123;&#125;</i>): Independent rendering axes; omitted axes default to true.</li>
                <li><i>GanttWorkspace.gridWidth</i> (default <i>Auto-fit</i>): Grid pane width in pixels. A positive finite width is used exactly. Omit it or pass <i>undefined</i> to fit complete columns after layout.</li>
                <li><i>GanttGrid.label</i> (default <i>undefined</i>): Accessible grid name.</li>
                <li><i>GanttTimeline.cellWidth</i> (default <i>112</i>): Positive finite width of each day, week or month interval in pixels.</li>
                <li><i>GanttTimeline.label</i> (default <i>undefined</i>): Accessible timeline name.</li>
                <li><i>GanttTimeline.scale</i> (default <i>'day'</i>): Time header interval.</li>
                <li><i>GanttEditor.task</i> (default <i>null</i>): Explicit nonnull task controls the open editor; null follows the session.</li>
                <li><i>GanttCalendarEditorModel.calendarId</i> (default <i>undefined</i>): Calendar to edit. Inside <i>p-gantt-editor</i> it falls back to the edited task's calendar, then its project's calendar.</li>
                <li><i>GanttCellDef.pGanttCellDef</i> (default <i>null</i>): Exact column ID; omitted, null or empty selects fallback content.</li>
                <li><i>GanttCellDef.pGanttCellDefExportRepresentationId</i> (default <i>undefined</i>): Portable output representation identity, retained independently of runtime content.</li>
                <li><i>GanttDiagnostics.severity</i> (default <i>'info'</i>): Minimum included diagnostic severity.</li>
                <li><i>GanttEditorDef.pGanttEditorDef</i> (default <i>null</i>): Primary structural selector.</li>
                <li><i>GanttHeaderDef.pGanttHeaderDef</i>: Primary structural selector.</li>
                <li><i>GanttResourceEditorModel.resource</i> (default <i>undefined</i>): Resource to edit. Inside <i>p-gantt-editor</i> it falls back to the resource of the chosen assignment of the edited task.</li>
                <li><i>GanttTaskbarDef.pGanttTaskbarDef</i> (default <i>null</i>): Exact task kind; omitted, null or empty selects fallback content.</li>
                <li><i>GanttTaskbarDef.pGanttTaskbarDefExportRepresentationId</i> (default <i>undefined</i>): Portable output representation identity.</li>
                <li><i>GanttTaskbarDef.pGanttTaskbarDefShell</i> (default <i>undefined</i>): Overrides the root's taskbar shell for this definition. Use the <i>shell</i> microsyntax key.</li>
                <li><i>GanttToolbar.label</i> (default <i>undefined</i>): Accessible toolbar name, defaulting to the tasks label.</li>
                <li><i>GanttTooltipDef.pGanttTooltipDef</i> (default <i>null</i>): Primary structural selector.</li>
                <li><i>GanttHistogram.bucket</i> (default <i>'day'</i>): Civil bucket scale.</li>
                <li><i>GanttHistogram.range</i>: Positive report range.</li>
                <li><i>GanttHistogram.resources</i> (default <i>undefined</i>): Omitted means all work resources; an empty list remains empty.</li>
                <li><i>GanttHistogram.zone</i>: Explicit display zone for civil bucket boundaries.</li>
                <li><i>GanttResourceDef.pGanttResourceDef</i> (default <i>null</i>): Exact resource kind; omitted, null or empty selects fallback content.</li>
                <li><i>GanttResourceDef.pGanttResourceDefExportRepresentationId</i> (default <i>undefined</i>): Portable output representation identity.</li>
                <li><i>GanttResourcePanel.mode</i> (default <i>'resources'</i>): Resources or individual assignment rows.</li>
            </ul>
            <h3 id="outputs">Outputs</h3>
            <ul>
                <li><i>commit</i>(GanttReadonly&lt;GanttCommit&gt;): Scoped authored and scheduled changes from the Store for one accepted transaction, including Undo and Redo.</li>
                <li><i>dateClick</i>(GanttDateInteractionEvent): Empty timeline activation.</li>
                <li><i>dateDblclick</i>(GanttDateInteractionEvent): Empty timeline double-click.</li>
                <li><i>expandedChange</i>(readonly GanttTaskRef[] | undefined): Expanded summary references. When omitted, summaries expand when they first appear.</li>
                <li><i>linkClick</i>(GanttLinkInteractionEvent): Existing dependency activation.</li>
                <li><i>linkCreate</i>(GanttLinkCreateEvent): Synchronous candidate dependency veto before its default transaction.</li>
                <li><i>linkDblclick</i>(GanttLinkInteractionEvent): Existing dependency double-click.</li>
                <li><i>operationError</i>(readonly GanttDiagnostic[]): Invalid presentation settings or unavailable actions.</li>
                <li><i>projectionChange</i>(GanttProjection): Runtime projection, independent of authored scheduling data.</li>
                <li><i>ready</i>(GanttReadyEvent): A complete current schedule is usable.</li>
                <li><i>resourceClick</i>(GanttResourceInteractionEvent): Activation from an optional resource view.</li>
                <li><i>selectionChange</i>(readonly GanttTaskRef[]): Independent view selection, with no authored transaction.</li>
                <li><i>sourceError</i>(GanttSourceError): Rejected source transitions preserve the previous valid plan.</li>
                <li><i>taskClick</i>(GanttTaskInteractionEvent): Task activation notification.</li>
                <li><i>taskDblclick</i>(GanttTaskInteractionEvent): Task double-click notification.</li>
                <li><i>taskDrag</i>(GanttTaskGestureEvent): Updated task drag preview.</li>
                <li><i>taskDragStart</i>(GanttTaskGestureEvent): Start of a task drag preview.</li>
                <li><i>taskDragStop</i>(GanttTaskGestureEvent): End of a task drag, including cancellation.</li>
                <li><i>taskMouseenter</i>(GanttTaskInteractionEvent): Task pointer entry notification.</li>
                <li><i>taskMouseleave</i>(GanttTaskInteractionEvent): Task pointer exit notification.</li>
                <li><i>taskResize</i>(GanttTaskResizeEvent): Updated task resize preview.</li>
                <li><i>taskResizeStart</i>(GanttTaskResizeEvent): Start of a task resize preview.</li>
                <li><i>taskResizeStop</i>(GanttTaskResizeEvent): End of a task resize, including cancellation.</li>
                <li><i>viewChange</i>(GanttView): Current root view, controlled through viewChange when bound.</li>
            </ul>
            <h3 id="methods">Methods</h3>
            <ul>
                <li><i>getStore</i>: <i>() =&gt; GanttStore</i> Resolve the currently accepted source.</li>
                <li><i>getSnapshot</i>: <i>() =&gt; GanttReadonly&lt;GanttSnapshot&gt;</i> Return the cached immutable snapshot of the accepted source.</li>
                <li><i>getActions</i>: <i>() =&gt; GanttActions</i> Resolve actions for the current view session.</li>
                <li><i>GanttWorkspace.focus</i>: <i>() =&gt; GanttResult&lt;void&gt;</i> Focus the mounted workspace.</li>
                <li><i>GanttGrid.focus</i>: <i>() =&gt; GanttResult&lt;void&gt;</i> Focus the mounted treegrid.</li>
                <li><i>GanttTimeline.focus</i>: <i>() =&gt; GanttResult&lt;void&gt;</i> Focus the mounted timeline region.</li>
                <li><i>GanttTimeline.reveal</i>: <i>(task: GanttTaskRef) =&gt; GanttResult&lt;void&gt;</i> Scroll a visible project task into view without changing the model.</li>
                <li><i>GanttEditor.focus</i>: <i>() =&gt; GanttResult&lt;void&gt;</i> Focus the first available native editor control.</li>
            </ul>
        </app-docsectiontext>
    `
})
export class GanttReferenceApiApiDoc {}
