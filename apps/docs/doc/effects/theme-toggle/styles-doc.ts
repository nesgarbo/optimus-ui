import { Component, signal } from '@angular/core';
import { ThemeToggle } from '@openng/optimus-ui/effects/theme-toggle';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'theme-toggle-styles-doc',
    standalone: true,
    imports: [ThemeToggle, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Pick a reveal with <i>animation</i>: <i>circle</i>, <i>diagonal</i>, <i>wipe</i> or <i>fade</i>. Use <i>selector</i> and <i>darkClass</i> to target another element, or set <i>selector</i> to null to only use the model.</p>
        </app-docsectiontext>
        <div class="card flex items-center gap-3">
            <p-theme-toggle animation="wipe" [duration]="600" [(dark)]="dark" />
            <p-theme-toggle animation="diagonal" [(dark)]="dark" />
            <p-theme-toggle animation="fade" [(dark)]="dark" />
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class ThemeToggleStylesDoc {
    dark = signal(false);

    code = {
        html: `<p-theme-toggle animation="wipe" [duration]="600" [(dark)]="dark" />`
    };
}
