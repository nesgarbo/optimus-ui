import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-architecture-initialize-and-clean-up-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Bind a valid <i>[value]</i> or <i>[store]</i> and a <i>pageId</i> before the root renders. Wait until Angular has initialized those inputs before you read <i>root.session()</i>: a parent constructor is too early and the accessor
                throws. Event handlers can use it after initialization.
            </p>
            <p>
                The root disposes the stores it creates for <i>[value]</i>. The helper disposes its store through its injection owner. A store supplied through <i>[store]</i> stays caller-owned, and the root cleans up its own session and
                subscriptions. Several roots can share a store and keep separate selection and view state. Dispose any optional workers, providers and resources your application creates as well; see
                <a routerLink="/diagram" fragment="ssr-and-lifecycle-usage" class="doc-link">SSR and lifecycle</a>.
            </p>
            <p>For reactive controls, update Angular signals from the <i>commit</i> output of the root or from a store subscription, and clean the subscription up. Calling <i>store.getSnapshot()</i> alone does not make a value reactive.</p>
        </app-docsectiontext>
    `
})
export class ArchitectureInitializeAndCleanUpDoc {}
