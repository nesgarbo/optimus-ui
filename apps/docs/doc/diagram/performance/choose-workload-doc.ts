import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-performance-choose-workload-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Try the complete model you intend to edit, including labels, custom components, groups, routed connectors and external measurement providers. A sparse graph and a model with rich forms or dense crossings put different demands on
                projection and rendering. The record counts of a fixture are examples, not supported capacities or response-time guarantees.
            </p>
            <p>
                Use local detail for editing and an overview for navigation. Keep the rich-view caps and the overscan appropriate to the content, and check that focused, selected and edited items stay reachable. Aggregate silhouettes keep the
                geometry of the graph that is offscreen reachable without mounting a content component for every record.
            </p>
        </app-docsectiontext>
    `
})
export class PerformanceChooseWorkloadDoc {}
