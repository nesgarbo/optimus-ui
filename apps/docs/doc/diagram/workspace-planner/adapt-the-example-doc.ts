import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-workspace-planner-adapt-the-example-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The source consists of the demo, <i>studio.ts</i>, <i>symbols.ts</i> and the styles. Replace <i>studioDocument()</i> to author another layout, keep the page, layer and symbol IDs consistent, and update both the floor drawing and the
                zone list when you change the architecture. Register another symbol and set its seat rule to add a new kind of object. The wall and door definitions share their opening endpoints, and each door leaf and swing use the same hinge and
                radius; these are drawn geometry, not clearance checks.
            </p>
            <p>
                The inspector and the floating tools can be replaced with plain HTML controls that call the same public session commands. The example has no collision engine, booking, construction verification or accessibility certification, objects
                may overlap or leave the plan, and there is no export action. The plan is synthetic and lives in memory for the mounted page.
            </p>
        </app-docsectiontext>
    `
})
export class WorkspacePlannerAdaptTheExampleDoc {}
