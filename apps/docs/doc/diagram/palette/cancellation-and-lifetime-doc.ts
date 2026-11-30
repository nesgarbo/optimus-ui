import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-palette-cancellation-and-lifetime-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Escape, an outside drop, stale geometry, item removal, registry changes, target replacement or destruction can cancel a placement preview. Completed managed insertions use the existing composite editing gateway. Approval or controlled
                proposals retain their own lifecycle; see Controlled State.
            </p>
            <p>
                <strong>Reset</strong> remounts the owned root with a fresh store, clears history and restores the original palette and view. A saved palette is separate from the diagram containing its inserted nodes; export either one according to
                what the application needs to persist.
            </p>
        </app-docsectiontext>
    `
})
export class PaletteCancellationAndLifetimeDoc {}
