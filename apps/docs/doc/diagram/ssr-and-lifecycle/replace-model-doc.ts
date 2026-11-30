import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-ssr-and-lifecycle-replace-model-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                For <i>[value]</i>, assign a new model reference to load a fresh store and session with empty history and a clean save baseline. Keep the reference stable between intentional reloads, and do not echo <i>commit</i> models back into
                this input.
            </p>
            <p>
                The root validates the candidate and the requested page before it cancels anything. An invalid update is reported through Angular's <i>ErrorHandler</i> and keeps the previous source, session, history and gesture. A later valid input
                recovers. A valid replacement cancels the routing in flight, disposes the old session, which ends its gestures, and installs the new one. The mounted viewport applies its normal initial framing again.
            </p>
            <p>
                Exactly one source is active. Switching from owned to borrowed disposes the owned store after the old session detaches. Switching between borrowed stores leaves both alive. Returning to owned mode creates a fresh store. A page-only
                change replaces the session and keeps the store and its history. A root also refuses a store it created itself as a <i>[store]</i>.
            </p>
            <p>For manually owned stores and controllers:</p>
            <ul>
                <li>Validate and create the successor before you change the root input.</li>
                <li>Adopt the new store and a page ID that exists in it.</li>
                <li>Rebind the controllers that depend on the page or the session to the new root session.</li>
                <li>Cancel, unsubscribe and dispose the predecessor controllers and the manually owned sessions.</li>
                <li>Dispose the predecessor store after the dependent views adopted the successor.</li>
            </ul>
            <p>
                A whole-model import or an Undo can replace the page set. Keep <i>pageId</i> valid after that change: a session is bound to a page and must not refer to a page that was removed. Import controllers created for an old session cannot be
                reused as if their ownership had not changed.
            </p>
        </app-docsectiontext>
    `
})
export class SsrAndLifecycleReplaceModelDoc {}
