import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-overlay-templates-keep-menu-and-command-behavior-intact-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Use <i>role="menuitem"</i>, <i>tabindex="-1"</i> and <i>aria-disabled</i> for custom menu entries. The part owns roving focus, arrows/Home/End, Enter/Space execution and Escape. Unavailable commands still expose their reason;
                <i>menu.execute</i> performs the current check. A close action uses <i>menu.close()</i> to restore invoker focus.
            </p>
            <p>A tooltip trigger reacts to hover/focus and Escape. It describes an existing control; it should not be the only place an essential instruction or action appears. See Toolbar and actions, Inspector and UI-parts reference.</p>
        </app-docsectiontext>
    `
})
export class OverlayTemplatesKeepMenuAndCommandBehaviorIntactDoc {}
