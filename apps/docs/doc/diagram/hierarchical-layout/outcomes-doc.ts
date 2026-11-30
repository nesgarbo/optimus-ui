import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-hierarchical-layout-outcomes-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The directive publishes the state, the progress and the diagnostics. A valid result on a managed store commits every position update together, and an unchanged result is <i>noop</i>. A controlled store produces a
                <i>pending</i> proposal for the host to decide. A failed or cancelled job applies no position. A change of options or provider and a change of model or geometry invalidate a running calculation, while already submitted controlled
                proposals stay with the host.
            </p>
            <p>
                The controller captures conservative measured footprints, validates the result and checks the current policy before it submits. Dense geometry, fixed overlaps or too little containment can fail even when a different manual arrangement
                would fit. The layered resource caps are 10,000 units and 40,000 edges; they are not browser latency guarantees.
            </p>
            <p>
                <b>Restart example</b> cancels the owned job, disposes the old store and restores the fixture and the options. Angular owns the teardown of the directive, the controller and the session. Ordinary Run, option edits and Undo keep the
                same store and session.
            </p>
        </app-docsectiontext>
    `
})
export class HierarchicalLayoutOutcomesDoc {}
