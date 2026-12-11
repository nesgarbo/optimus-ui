import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-features-internationalization-timezones-enter-dates-in-the-display-zone-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Read <i>text</i>, <i>locale</i>, and <i>displayZone</i> from <i>GANTT_CONTEXT</i> to show dates the way the Grid does. <i>toGanttCivilTime</i> turns a stored instant into the wall time in a zone, and <i>fromGanttCivilTime</i> turns
                typed wall time back into an instant.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>In Istanbul, <i>2026-11-16T06:00:00Z</i> reads as <i>2026-11-16T09:00:00.000</i>, and typing <i>2026-11-16T09:00</i> stores <i>2026-11-16T06:00:00.000Z</i>.</p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesInternationalizationTimezonesEnterDatesInTheDisplayZoneDoc {
    readonly code1: Code = {
        typescript: `import { Component, computed, inject } from '@angular/core';
import { GANTT_CONTEXT, GANTT_EDITOR_CONTEXT, fromGanttCivilTime, toGanttCivilTime, type GanttCivilChoice } from '@openng/optimus-ui/gantt';

@Component({
    selector: 'app-deadline-field',
    template: \`
        <label>
            {{ gantt.text().formatFieldHint('Deadline', gantt.displayZone()) }}
            <input type="datetime-local" step="1" [value]="text()" (change)="apply($any($event.target).value)" />
        </label>
    \`
})
export class DeadlineField {
    protected readonly gantt = inject(GANTT_CONTEXT);
    private readonly editor = inject(GANTT_EDITOR_CONTEXT);

    protected readonly text = computed(() => {
        const deadline = this.editor.draft().deadline;
        const civil = deadline ? toGanttCivilTime(deadline, this.gantt.displayZone()) : null;

        return civil?.ok ? civil.value : '';
    });

    apply(text: string, choice?: GanttCivilChoice) {
        const at = fromGanttCivilTime(text, this.gantt.displayZone(), choice);

        if (!at.ok) return at.diagnostics;

        return this.editor.setDraft({ ...this.editor.draft(), deadline: at.value }).diagnostics;
    }
}`
    };
}
