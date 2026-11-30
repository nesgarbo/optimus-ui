import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-workspace-planner-fixed-architecture-useful-editing-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The studio is authored at one world unit per centimeter. The outer drawing is 1040 by 700 units, shown as 10.4 by 7 m. The X and Y fields of the inspector are the saved, unrotated top-left corner, and width and depth describe the
                local body. The scale is fixture data, not a conversion from CSS pixels or a measured building.
            </p>
            <p>
                The architecture lives on a locked layer. Furniture and equipment live on another layer, with record constraints that permit movement and rotation, and only meeting tables permit resizing, within 90 to 260 cm of width and 75 to 220 cm
                of depth. Zones are drawn on the fixed background rather than being containers, so they impose no hidden ownership. The center of an object names the zone shown in the lower strip, or Open work area outside the zones.
            </p>
            <b>Lock equipment</b> keeps the console, the camera and the two racks selectable but locked. The inspector, the floating actions and the pointer handles all follow the same editing policy. <b>Read-only</b> keeps selection and navigation
            while it blocks editor writes, insertion, history replay and layer changes. <b>Hide furniture</b> changes the real furniture layer through the structural editor, hidden objects leave the selection, and Undo restores the visibility.
            <b>Zones</b>, <b>Snap</b>, the inspector and the policy presets are local choices, not model edits. The inspector overlays the canvas at every width.
        </app-docsectiontext>
    `
})
export class WorkspacePlannerFixedArchitectureUsefulEditingDoc {}
