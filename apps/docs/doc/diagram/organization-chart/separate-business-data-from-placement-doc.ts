import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-organization-chart-data-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>DiagramDataController</i> maps the stable business IDs of the employees through the namespace <i>staff</i>. <i>parentId</i> with <i>hierarchy: 'connectors'</i> creates manager-to-employee relationships and does not put employees
                inside manager containers. The node data lives under <i>node.data.staff</i>, where the custom employee template reads name, role and team. The direct reports and the manager of the selected person come from the current saved
                connectors, never from a second copy of the directory hierarchy.
            </p>
            <p>
                The mapping leaves out <i>nodeFields</i>, so the initial bounds are creation-only. Later directory refreshes update the mapped data and relationships and keep the placement of the user. <i>treeDiagramLayout</i> needs a directed
                forest: one parent per employee and no cycle. A missing manager or an invalid topology has to be corrected in the source data, because the chart does not infer a valid reporting structure.
            </p>
            <p>
                The initial arrangement of the seven people is already authored, and the layout runs only when the user asks. A committed arrangement changes the positions in one history action. Undo affects the diagram and does not undo changes in
                an external directory; a later refresh uses the next authoritative source snapshot again.
            </p>
        </app-docsectiontext>
    `
})
export class OrganizationChartDataDoc {}
