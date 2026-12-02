import { Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'accessibility-doc',
    standalone: true,
    imports: [AppDocSectionText],
    template: ` <app-docsectiontext>
        <h3>Screen Reader</h3>
        <p>
            FieldError is a live region: its root element has <i>aria-live="polite"</i>, so a screen reader announces an error when it appears. The <i>pFieldError</i> directive sets <i>aria-describedby</i> on a native input while the errors are
            shown, pointing at the message. With <i>p-fielderror</i> used by hand, give it an <i>id</i> and reference it from the control with <i>aria-describedby</i>.
        </p>

        <h3>Keyboard Support</h3>
        <p>Component does not include any interactive elements.</p>
    </app-docsectiontext>`
})
export class AccessibilityDoc {}
