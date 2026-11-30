import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-labels-controls-and-reset-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Each saved change uses a content or geometry gateway. <strong>Undo</strong> uses the current command policy. <strong>Reset</strong> replaces the owned store, clears history and local choices, remounts the root and restores the
                original fitted view. Buttons and native editing keys provide alternatives to pointer interaction.
            </p>
        </app-docsectiontext>
    `
})
export class LabelsControlsAndResetDoc {}
