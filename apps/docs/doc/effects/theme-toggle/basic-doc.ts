import { Component, signal } from '@angular/core';
import { ThemeToggle } from '@openng/optimus-ui/effects/theme-toggle';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'theme-toggle-basic-doc',
    standalone: true,
    imports: [ThemeToggle, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>
                A circle grows from the button and reveals the new theme using the View Transitions API. It toggles the <i>dark</i> class on <i>html</i> and falls back to an instant switch when unsupported or when reduced motion is on. Bind
                <i>[(dark)]</i> for the state.
            </p>
        </app-docsectiontext>
        <div class="card flex items-center gap-3">
            <p-theme-toggle [(dark)]="dark" storageKey="optimus-effects-theme" />
            <span>{{ dark() ? 'Dark' : 'Light' }}</span>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class ThemeToggleBasicDoc {
    dark = signal(false);

    code = {
        html: `<p-theme-toggle [(dark)]="dark" storageKey="theme" />`
    };
}
