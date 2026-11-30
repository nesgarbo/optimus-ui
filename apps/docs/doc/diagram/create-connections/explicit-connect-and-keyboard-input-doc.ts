import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-create-connections-explicit-connect-and-keyboard-input-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Choose <b>Connect</b>, click the source port, then click the target port. The tool also permits node-body endpoints: click Source's body, then Target's body. Port endpoints remain tied to those ports; body endpoints attach to the
                computed node boundary. Choose Connect again to return to Select.
            </p>
            <p>For a keyboard path using the canvas:</p>
            <ol>
                <li>Focus the canvas with Tab. Press Enter to focus the first entity if none is focused.</li>
                <li>Use arrows to focus Source, then press <b>C</b> to switch to Connect.</li>
                <li>Press Enter to start from the focused node's body.</li>
                <li>Use arrows to focus Target, then Enter to complete the connection.</li>
            </ol>
            <p>
                For named port endpoints, choose Connect, focus a node so its ports are visible, Tab to its <b>Connect port Output on Source</b> button and press Enter. Focus Target, Tab to <b>Connect port Input on Target</b> and press Enter. The
                viewport's native port buttons activate the same connection session. Their accessible names use each node and port's title. Space activates a native button too.
            </p>
        </app-docsectiontext>
    `
})
export class CreateConnectionsExplicitConnectAndKeyboardInputDoc {}
