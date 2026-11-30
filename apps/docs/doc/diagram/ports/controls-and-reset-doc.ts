import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-ports-controls-and-reset-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The demos expose named buttons for the same operations, so dragging is optional. Use Create connections for port dragging, keyboard connection mode and cancellation. <strong>Undo</strong> uses <i>DiagramCommandButton</i> and its
                current command policy. <strong>Reset</strong> replaces the owned store, clears history and local controls, remounts the root, and restores the initial fitted view. Measured layout changes remain presentation state rather than saved
                edits.
            </p>
        </app-docsectiontext>
    `
})
export class PortsControlsAndResetDoc {}
