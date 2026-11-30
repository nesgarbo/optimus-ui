import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-accessibility-custom-content-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The default context menu supports menu roles, arrow navigation and closing with Escape or Tab. Tooltips use focus and hover and take <i>aria-describedby</i> ownership. Custom templates must keep the appropriate roles, focusable
                controls, disabled state and closing behavior, and actionable content must not live only in hover text. Use <i>[data-diagram-interactive]</i> for application controls that own their input.
            </p>
            <p>
                Theme customization must keep the focus visible, and the names, labels, status and unavailable reasons readable in both color schemes: <i>diagram.selection.focus.color</i> styles the focus ring of the viewport. Under
                <i>prefers-reduced-motion: reduce</i> the viewport turns off the transitions and animations of everything inside it, including your own node content; animations outside the viewport need their own treatment. Check the authored colors
                and the symbols in the real contrast and forced-colors environment of the application.
            </p>
        </app-docsectiontext>
    `
})
export class AccessibilityCustomContentDoc {}
