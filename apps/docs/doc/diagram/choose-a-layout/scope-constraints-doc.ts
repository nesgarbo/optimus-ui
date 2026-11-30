import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-choose-a-layout-scope-constraints-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                A layout acts on the visible direct units of the active page, or on the expanded container named by <i>parentId</i>. The selection never restricts the scope. A compound is one rigid unit: its descendants keep their local positions,
                ports and authored paths. To arrange its children, run a separate layout inside that container. The contents of a pool or lane belong to swimlanes; a generic layout can move the pool as a rigid page unit.
            </p>
            <p>
                Measured rotated bodies, annotations and ports add conservative footprints. Pins keep exact current positions, and locked or otherwise unavailable units can become fixed too. Contradictory pins, crowded regions, unsupported topology
                or too little fixed containment produce diagnostics and leave the graph unchanged. Some solvers use conservative packing, so a failure does not prove that no arrangement exists.
            </p>
        </app-docsectiontext>
    `
})
export class ChooseALayoutScopeConstraintsDoc {}
