import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-workspace-planner-keep-four-kinds-of-state-separate-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The Diagram store owns the identity, bounds, rotation, metadata and layer visibility of the furniture, with one ordinary edit history.</p>
            <p>The Diagram session owns selection, focus, the active tool, the transform preview and the viewport, all local to the session.</p>
            <p>The host UI owns the inspector, the draft fields, the zone labels, snapping, read-only and equipment-lock presets, which are not model edits.</p>
            <p>Derived host values give the capacity and the zone of the selected object, recomputed from the saved model and the public scene.</p>
            <p>
                The initial 22 sample seats are 8 workstation, 10 meeting and 4 lounge seats. A desk or the console counts one, Meeting 6 counts six, Huddle 4 counts four, each sofa counts two and other equipment counts none. An inserted object
                copies the seat count of its kind, resizing a table changes geometry without inventing seats, and hidden or locked objects still count because they remain in the model. The total is fixture arithmetic, not occupancy or booking data.
            </p>
            <p>
                Restart replaces the store and mounts a fresh root: history is cleared, Desk 01 is selected, layer visibility returns and every local choice goes back to its default. Undo cannot recover the previous store. Destroying the component
                disposes the store and the symbol registry.
            </p>
        </app-docsectiontext>
    `
})
export class WorkspacePlannerKeepFourKindsOfStateSeparateDoc {}
