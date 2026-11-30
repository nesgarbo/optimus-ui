import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-accessibility-validate-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Test the keyboard authoring, the explorer navigation, the focus recovery, the native fields and the policy feedback with the editor parts and the custom content you use. Screen reader speech and navigation, and physical touch, pen and
                real IME input, have not been verified: check your application with its target screen readers and devices. Emulated browser media and input do not establish assistive-technology or device support.
            </p>
            <p>
                Editable labels expose a named Edit action and a visible keyboard focus. Labels that the core denies stay readable without an edit role, cursor or tab stop. The individual connection ports use both the node and the port permissions,
                and permanently unavailable handles are absent. Policy changes update these states immediately.
            </p>
            <p>
                See also <a routerLink="/diagram" fragment="keyboard-and-input-usage" class="doc-link">Keyboard and input</a>, <a routerLink="/diagram" fragment="slots-and-contexts-usage" class="doc-link">Slots and contexts</a>,
                <a routerLink="/diagram" fragment="theming-styles" class="doc-link">Theming</a> and <a routerLink="/diagram" fragment="supported-profiles-portable-model" class="doc-link">Supported profiles</a>.
            </p>
        </app-docsectiontext>
    `
})
export class AccessibilityValidateDoc {}
