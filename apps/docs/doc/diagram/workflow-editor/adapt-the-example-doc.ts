import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-workflow-editor-adapt-the-example-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Replace the initial model with your own workflow. Keep the store and the session as the only editing authority, and let the commands and forms use their normal availability checks. Dispose the commit subscription, the store, the
                palette registration, the collection and the registry when their owner is destroyed. The example has no persistence, so edits and the note disappear when it is recreated.
            </p>
            <p>
                The source includes the demo, the inspector panel component and the shared editor frame, which inherits the theme and handles expansion, responsive controls and framing. Camera changes never change saved geometry, and opening or
                closing a sidebar does not resize or recenter the drawing.
            </p>
        </app-docsectiontext>
    `
})
export class WorkflowEditorAdaptTheExampleDoc {}
