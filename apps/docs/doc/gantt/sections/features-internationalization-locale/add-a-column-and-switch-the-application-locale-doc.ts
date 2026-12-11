import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-features-internationalization-locale-add-a-column-and-switch-the-application-locale-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Bind the same <i>columns</i> array across locale changes. The <i>locale</i> input controls formatting and collation. Pass updated <i>text</i> overrides for the translated labels.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                When the app calls <i>setLocale('tr-TR')</i>, the headers become <strong>Name</strong>, <strong>Başlangıç</strong>, <strong>Bitiş</strong>, <strong>Süre</strong>, and <strong>Planned effort</strong>. Switch back to <i>en-US</i> to
                restore the English default labels. The three reused default entries follow <i>[text]</i>. The two explicit headers stay as supplied.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesInternationalizationLocaleAddAColumnAndSwitchTheApplicationLocaleDoc {
    readonly code1: Code = {
        typescript: `import { Component, computed, input, signal } from '@angular/core';
import { defaultGanttColumns, type GanttColumn, type GanttId, type GanttModel, type GanttReadonly, type GanttTextOverrides } from '@openng/optimus-ui/gantt';
import { GanttModule } from '@openng/optimus-ui/gantt';

@Component({
    selector: 'app-plan-grid',
    imports: [GanttModule],
    template: \`
        <p-gantt-root [value]="plan()" [projectId]="projectId()" [columns]="columns" [locale]="locale()" [text]="text()">
            <p-gantt-workspace>
                <p-gantt-grid />
                <p-gantt-timeline />
            </p-gantt-workspace>
        </p-gantt-root>
    \`
})
export class PlanGrid {
    readonly plan = input.required<GanttReadonly<GanttModel>>();
    readonly projectId = input.required<GanttId>();

    readonly locale = signal<'en-US' | 'tr-TR'>('en-US');
    readonly text = computed<GanttTextOverrides>(() => (this.locale() === 'tr-TR' ? { name: 'Görev adı', start: 'Başlangıç', finish: 'Bitiş', duration: 'Süre' } : {}));

    readonly columns: readonly GanttColumn[] = [
        ...defaultGanttColumns.map((column) => (column.value.kind === 'builtin' && column.value.field === 'name' ? { ...column, header: 'Name' } : column)),
        {
            id: 'planned-effort',
            header: 'Planned effort',
            width: 160,
            value: { kind: 'builtin', field: 'work' }
        }
    ];

    setLocale(locale: 'en-US' | 'tr-TR'): void {
        this.locale.set(locale);
    }
}`
    };
}
