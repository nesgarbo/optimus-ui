import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-toolbar-and-actions-bind-view-preferences-to-their-owner-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>DiagramViewControlsUI</i> requires <i>aidOptions</i> and emits <i>aidOptionsChange</i>. Update the host signal and pass it back to the root and control. Grid, Snap and Rulers are runtime preferences; zoom/Fit execute shared view
                commands. They do not become saved node data or a history entry.
            </p>
        </app-docsectiontext>
    `
})
export class ToolbarAndActionsBindViewPreferencesToTheirOwnerDoc {}
