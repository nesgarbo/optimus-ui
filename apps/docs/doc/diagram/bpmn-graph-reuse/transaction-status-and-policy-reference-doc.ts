import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-bpmn-graph-reuse-transaction-status-and-policy-reference-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>session.clipboard.run('copy' | 'cut' | 'paste', transport, target?)</i> uses the asynchronous clipboard transport, and <i>duplicate(selectedIds)</i> copies locally. Palette placement and paste can require connection approval,
                followed by host acceptance in controlled mode. Resolve the current request with <i>connections.resolve(request.id, accepted)</i>, and never reuse a stale request ID. The Controlled state page describes the two approval steps.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                Paste adds the graph and updates the page catalogs in one transaction and one Undo step. Permissions, layer and parent locks, vetoes and required approvals still apply, Undo and Redo included. Show a pending status until the edit
                commits, and show the diagnostics when it is rejected. A rejection leaves the nodes, the connectors, the catalogs and the revision unchanged.
            </p>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>Without the installed module, the payloads remain opaque and unresolved for recovery and must not reactivate references implicitly. The notation setup and clipboard pages describe the generic contracts.</p>
        </app-docsectiontext>
    `
})
export class BpmnGraphReuseTransactionStatusAndPolicyReferenceDoc {}
