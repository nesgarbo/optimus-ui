import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-workspace-planner-what-diagram-supplies-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Diagram supplies the store and session, registered symbol rendering, selection, pointer transforms, keyboard handles, snapping, navigation, structural layer edits, arrangement commands and ordinary history. The furniture artwork is
                defined with inert path, rectangle and ellipse graphics, and each instance references its symbol ID while keeping its own bounds, rotation and metadata.
            </p>
            <p>
                The host owns the fixture, the insertion palette, the policy presets, the inspector, the zone names, the upright labels and the capacity arithmetic. Insertion runs <i>session.connections.execute</i> with a composite paste command, so
                it follows the constraints and the history of the editor; inspector transforms use <i>session.edit</i>, and layer visibility uses <i>session.structure.execute</i>. No raw store write bypasses the policy.
            </p>
            <p>
                Labels follow the world bounds of <i>root.scene()</i> inside the projected world of the viewport, and their text stays upright and screen-sized through rotation, resizing, pan and zoom. At a very small overview zoom only the labels of
                selected objects remain.
            </p>
        </app-docsectiontext>
    `
})
export class WorkspacePlannerWhatDiagramSuppliesDoc {}
