import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-content-controls-and-lifetime-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The demos use Optimus UI showcase controls in both previews. Node-content UI uses the selected preset. <strong>Reset</strong> replaces and disposes the owned store, remounts the root, resets local choices and restores the original
                fitted view. Application storage and component-local drafts remain application responsibilities.
            </p>
        </app-docsectiontext>
    `
})
export class ContentControlsAndLifetimeDoc {}
