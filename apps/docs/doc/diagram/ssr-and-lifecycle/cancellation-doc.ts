import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-ssr-and-lifecycle-cancellation-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Persistence, data, layout and import operations have explicit request and revision ownership. Cancelling an operation, or starting a newer one, makes the old completion ineligible for adoption. Providers must observe the abort signal
                they receive and release their own listeners and resources. Cancelling locally does not prove that remote storage stopped, and the acknowledgement of a durable save still refers to the exact checkpoint that was captured. Retry a
                failed save with the semantics of its original checkpoint.
            </p>
            <p>
                Browser printing involves resource readiness and a separate user print action, and <i>close()</i> releases the prepared resources. A worker factory must return a fresh dedicated worker for each layout job and keep the deployed worker
                URL and the content security policy under the control of the application.
            </p>
            <p>
                Fonts and assets can change measurements without changing saved bounds; refresh approved metrics as described in <a routerLink="/diagram" fragment="geometry-and-measurement-usage" class="doc-link">Geometry and measurement</a>. Node
                virtualization can mount content again, so persisted field state belongs in the store while unsaved local drafts need an application owner.
            </p>
            <p>
                Check store retention, measurement observers and cancelled routing callbacks with your own templates and providers. Repeat mounting, unmounting and model replacement while you observe memory and listeners. See
                <a routerLink="/diagram" fragment="performance-usage" class="doc-link">Performance</a> for workload and resource guidance.
            </p>
        </app-docsectiontext>
    `
})
export class SsrAndLifecycleCancellationDoc {}
