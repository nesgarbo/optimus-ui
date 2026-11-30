import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-spiral-funnel-and-fishbone-layouts-limits-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Every mode accepts the direction (Down by default), <i>nodeGap</i> (32 by default), exact <i>pinnedIds</i> and the <i>parentId</i> scope of an expanded container. Funnel and fishbone use the default rank gap 64, and the spiral rejects
                it. Gap values follow the common finite range of 0 to 100,000. Pins must agree with one rigid translation of the whole arrangement, and conflicts or too little containment fail atomically: the order, the turn and the domain records
                are never changed to force a fit.
            </p>
            <p>
                True incremental ordering, <i>componentGap</i> and the options of other families are rejected. Compounds stay rigid and the child positions of pools and lanes stay with swimlanes. The caps are 500 units and 2,000 edges; a fishbone has
                at most 128 branches and 32 direct causes per branch within the total budget. The spiral has bounded candidate and pair work and can return a budget diagnostic before it reaches the unit cap.
            </p>
            <p>
                These are source resource caps, not latency promises. Validation and bounded sorts can keep the host busy before the next cooperative yield. Each demo keeps failures visible, applies no partial layout, and offers Cancel, one-step Undo
                and Restart that tears down the owned store.
            </p>
        </app-docsectiontext>
    `
})
export class SpiralFunnelAndFishboneLayoutsLimitsDoc {}
