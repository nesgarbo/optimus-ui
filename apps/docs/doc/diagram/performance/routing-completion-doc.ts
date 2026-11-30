import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-performance-routing-completion-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Pending routing is distinct from an accepted model edit. Present the pending, settled and fallback states clearly in your application and keep the reported diagnostics. A layout worker handles the computation of the provider; the
                validation, the application and the settlement of the connectors still have their own ownership and cancellation boundaries. Keep newer edits and disposed sessions from adopting old work.
            </p>
        </app-docsectiontext>
    `
})
export class PerformanceRoutingCompletionDoc {}
