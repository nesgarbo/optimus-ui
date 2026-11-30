import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-layout-execution-and-ownership-capacity-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Use the source caps of the chooser page and the topology and geometry limits of each family to reject unsupported input before you promise a result. Preparation has a ceiling of 10,000 units and 40,000 edges, many providers have
                smaller caps and extra work or search budgets, and final coordinates are bounded to one billion. Validating the result and the conservative footprint checks also take host time.
            </p>
            <p>
                Passing provider examples, resource caps, worker transport or bounded work checks does not establish measured production latency for layout, routing or ordinary edits. Cooperative scheduling yields between provider steps, but a step,
                the validation, the geometry capture, the transport or the commit can still keep the host busy before the next yield. These focused demos show usage and ownership, not enterprise capacity or benchmarks. Choose your application limits
                from representative production graphs and deployment evidence.
            </p>
        </app-docsectiontext>
    `
})
export class LayoutExecutionAndOwnershipCapacityDoc {}
