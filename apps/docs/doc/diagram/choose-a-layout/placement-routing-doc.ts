import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-choose-a-layout-placement-routing-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                A layout changes saved node positions in one transaction. It keeps node sizes, ports, annotations, and the direction, path type and waypoints of every saved connector. Rendered endpoints follow the moved nodes, and the geometry local
                to a container follows its owner. A layout never replaces saved paths with new automatic routes. Cycle handling may reverse an edge internally for ranking, but it does not reverse that saved connector. An accepted layout on a managed
                store is one Undo action.
            </p>
            <p>
                Use Arrange to align or distribute chosen records by hand, and connector routing for obstacle detours after the placement. A layout reserves the measured space of bodies, ports and labels. It does not optimize connector routes, and it
                does not guarantee crossing-free edges.
            </p>
        </app-docsectiontext>
    `
})
export class ChooseALayoutPlacementRoutingDoc {}
