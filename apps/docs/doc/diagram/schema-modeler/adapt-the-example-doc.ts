import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-schema-modeler-adapt-the-example-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Replace the initial ER records, keeping native IDs globally distinct and row endpoints valid. Keep selection, permissions and history under the same session. The host subscribes to commits for its element list and the availability of
                the field action, and releases the subscription, the store and the symbol registry on teardown. Persistence belongs to the application.
            </p>
            <p>
                The source includes the demo and the shared editor frame component that handles expansion, responsive controls and camera framing. The frame creates no semantic owner or history, and camera changes never alter the model. Opening or
                closing a sidebar overlays the drawing without resizing it, and selection or container resizing keeps your pan and zoom.
            </p>
        </app-docsectiontext>
    `
})
export class SchemaModelerAdaptTheExampleDoc {}
