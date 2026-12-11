import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-features-internationalization-locale-set-display-formatting-and-text-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Set <i>locale</i> on <i>p-gantt-root</i> for date and number formatting, search, and collation. Bind a <i>GanttTextOverrides</i> object to <i>[text]</i> for native labels and announcements. Supply only the keys you want to translate.
                Gantt uses English for omitted keys.
            </p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Bind <i>[text]="turkishText"</i> with <i>locale="tr-TR"</i>. Supply a new object when the application language changes. <i>name</i> labels both the default Name column and the native editor field. The original entries from
                <a [routerLink]="'/gantt/reference/api'" fragment="default-grid-columns" class="doc-link"><i>defaultGanttColumns</i></a> retain automatic header translation when you add or reorder columns. A copied or application-defined column keeps
                the literal header you supply.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesInternationalizationLocaleSetDisplayFormattingAndTextDoc {
    readonly code1: Code = {
        typescript: `import type { GanttTextOverrides } from '@openng/optimus-ui/gantt';

const turkishText: GanttTextOverrides = {
    tasks: 'Görevler',
    timeline: 'Zaman çizelgesi',
    name: 'Görev adı',
    start: 'Başlangıç',
    finish: 'Bitiş',
    duration: 'Süre',
    gridWidth: 'Tablo genişliği',
    formatColumnWidthLabel: (header) => \`\${header} sütununun genişliği\`,
    formatPlanUpdated: (revision) => \`Planın \${revision}. sürümü kaydedildi.\`
};`
    };
}
