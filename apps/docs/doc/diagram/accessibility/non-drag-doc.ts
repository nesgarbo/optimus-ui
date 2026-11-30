import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-accessibility-non-drag-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Operation</th>
                            <th>Available alternative</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Move</td>
                            <td><i>Alt+Arrow</i> nudges, or the numeric transform controls.</td>
                        </tr>
                        <tr>
                            <td>Resize, rotate</td>
                            <td>The numeric inspector, the command actions, or <i>Enter</i> and <i>Space</i> on a handle.</td>
                        </tr>
                        <tr>
                            <td>Connect, reconnect</td>
                            <td>Keyboard endpoints and named ports, with rule feedback.</td>
                        </tr>
                        <tr>
                            <td>Add a palette item</td>
                            <td>Choose an item and use the placement workflow that needs no dragging.</td>
                        </tr>
                        <tr>
                            <td>Arrange, duplicate, remove</td>
                            <td>Commands that follow the policy, and the inspector actions.</td>
                        </tr>
                        <tr>
                            <td>Pool, lane and phase changes</td>
                            <td>The named controls of the swimlane editor.</td>
                        </tr>
                        <tr>
                            <td>Page and layer changes</td>
                            <td>The workspace controls, with explicit host ownership.</td>
                        </tr>
                        <tr>
                            <td>Layout</td>
                            <td>The run and cancel controls with progress and result feedback.</td>
                        </tr>
                        <tr>
                            <td>Import, export, print</td>
                            <td>Named controls, review of the candidate and its fidelity, and explicit acceptance.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Each owning guide includes its supported path. Keyboard input does not make an unavailable action available, because the execution of a command rechecks the policy. <i>DiagramCommandButton</i> binds the native disabled state,
                <i>aria-disabled</i> and a title with the reason from the current state of the command.
            </p>
        </app-docsectiontext>
    `
})
export class AccessibilityNonDragDoc {}
