import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-reference-internationalization-runtime-and-export-text-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>GanttTextOverrides</i> is <i>Partial&lt;GanttText&gt;</i>. Bind it to the root's <i>text</i> input to override native labels and formatting callbacks. <i>resolveGanttText()</i> fills omitted keys from <i>ENGLISH_GANTT_TEXT</i>. Use
                <i>formatDiagnostic</i> to display a translation while retaining the original diagnostic code, message, and provenance in results and events.
            </p>
            <p>
                <i>formatTaskDuration</i> supplies the unit words for every duration and work text: Grid cells, cell <i>value</i>, Timeline labels, and gesture announcements. It receives the number already formatted for the root's <i>locale</i> and
                the display unit. Durations show in days, using the project's hours per day, and work shows in hours.
            </p>
            <p>
                To translate task gesture announcements, use <i>formatGestureMoveStart</i> and <i>formatGestureResizeStart</i> for the opening messages. The move formatter receives the task name, start, finish, and duration. The resize formatter
                receives the task name and a formatted description of the edge date and duration. Use <i>formatGestureMoveComplete</i> and <i>formatGestureResizeComplete</i> for the messages after a change commits. Both receive the formatted date
                range and any adjustment message. Use <i>gestureMoveCancelled</i> and <i>gestureResizeCancelled</i> for cancellation.
            </p>
            <p>
                The default schedule columns use <i>name</i>, <i>start</i>, <i>finish</i>, and <i>duration</i>. A root capture carries those resolved headers into visual output. Explicit output columns supply their own headers. See the
                <a [routerLink]="'/gantt/reference/api'" fragment="generated-declarations" class="doc-link">Gantt API</a> for the complete text type.
            </p>
        </app-docsectiontext>
    `
})
export class GanttReferenceInternationalizationRuntimeAndExportTextDoc {}
