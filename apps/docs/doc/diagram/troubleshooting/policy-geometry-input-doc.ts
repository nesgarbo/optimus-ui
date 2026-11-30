import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-troubleshooting-policy-geometry-input-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                An unavailable command can be blocked by the read-only policy, by locks on the record, its ancestors or its layer, by the constraints of an action or by semantic validation. Inspect <i>availability()</i> and the <i>state()</i> of the
                command, and show the first useful reason. The current policy is checked again when you execute an action, accept an import or replay the history. Direct writes of the host to the store have separate application authority.
            </p>
            <p>
                If nested content moves unexpectedly, check the parent-local coordinates and the full transform rather than copying world bounds into a local record. Measured content is runtime geometry: invalidate the approved measurements after a
                meaningful change of fonts or assets. Fixed and dynamic ports use different units. A visual frame is not a structural container or a connection endpoint.
            </p>
            <p>
                If the graph shortcuts affect a form, keep native controls or mark the custom interactive region with <i>[data-diagram-interactive]</i>, and let composition events finish. If an edited value disappears after a remount, distinguish
                unsaved local drafts from the committed data of <i>pDiagramField</i> or of an action. If the graph focus differs from the selection, use the documented selection mode rather than assuming that they are the same state. See
                <a routerLink="/diagram" fragment="keyboard-and-input-usage" class="doc-link">Keyboard and input</a>.
            </p>
        </app-docsectiontext>
    `
})
export class TroubleshootingPolicyGeometryInputDoc {}
