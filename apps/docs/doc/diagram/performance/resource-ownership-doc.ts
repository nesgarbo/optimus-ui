import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-performance-resource-ownership-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Test mounting, unmounting, model replacement and cancelled asynchronous work with your real node templates and providers. Release listeners, workers, object URLs and external subscriptions with their owner. Keep durable content in the
                store and give unsaved local drafts an explicit owner, so that mounting a view again does not lose them silently.
            </p>
            <p>
                Observe the browser and the real user journeys when you choose application budgets. View counts, source limits and callback durations describe different boundaries; they do not establish completed paint, sustained responsiveness or
                retained-heap behavior. See <a routerLink="/diagram" fragment="ssr-and-lifecycle-usage" class="doc-link">SSR and lifecycle</a> and
                <a routerLink="/diagram" fragment="layout-execution-and-ownership-usage" class="doc-link">Layout execution</a>.
            </p>
        </app-docsectiontext>
    `
})
export class PerformanceResourceOwnershipDoc {}
