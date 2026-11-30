import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-force-layout-bounds-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The source accepts at most 2,000 nodes and 10,000 edges. Further counted work, spatial-query and coordinate budgets can reject a graph below those caps. Reduce the node count, the density or the iterations when a budget diagnostic
                reports that limit. Force computation is not a benchmark in this small example.
            </p>
            <p>
                The default directive executor yields cooperatively on the main thread. It cannot interrupt the middle of a provider step, and a worker does not remove the cost of preparation or of committing the result, so no end-to-end latency
                guarantee is implied. The layout execution page explains explicit worker assets, fallback and stale-result handling.
            </p>
            <p>
                Cancellation, failure and stale input apply no layout positions. Run and Undo keep the store and the session stable, and Restart cancels the current job and disposes the previous store. Angular cleans up the controller and the
                subscriptions of the directive.
            </p>
        </app-docsectiontext>
    `
})
export class ForceLayoutBoundsDoc {}
