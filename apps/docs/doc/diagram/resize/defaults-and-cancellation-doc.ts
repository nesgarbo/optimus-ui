import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-resize-defaults-and-cancellation-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Setting or action</th>
                            <th>Behavior</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>editingOptions</i></td>
                            <td>Defaults to <i>&#123;&#125;</i>; ordinary editable nodes may resize</td>
                        </tr>
                        <tr>
                            <td>Omitted minimum / maximum</td>
                            <td>Minimum dimension 1 world unit; no maximum</td>
                        </tr>
                        <tr>
                            <td>Omitted command <i>anchor</i></td>
                            <td><i>nw</i></td>
                        </tr>
                        <tr>
                            <td><i>preserveAspect</i> / per-node <i>aspectRatio</i></td>
                            <td>Off unless enabled; when enabled, use the scale with the greatest absolute change from 1 (X wins a tie) for both axes</td>
                        </tr>
                        <tr>
                            <td>Corner drag</td>
                            <td>Opposite corner is the fixed anchor; preview until release, one committed Undo step</td>
                        </tr>
                        <tr>
                            <td>Escape during a gesture</td>
                            <td>Discard preview; authored geometry and history remain unchanged</td>
                        </tr>
                        <tr>
                            <td>Pointer cancellation, lost capture or window blur</td>
                            <td>Cancel the unfinished gesture</td>
                        </tr>
                        <tr>
                            <td>Reset in these examples</td>
                            <td>Restore the model, draft dimensions, history, selection and initial fitted view</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                For keyboard input, select the node, Tab to a resize handle and press Enter or Space: the built-in handle grows both axes by 10% around the opposite corner. Use the numeric controls for an exact size or a smaller size. Undo is
                available through the command row and the default Command/Ctrl+Z shortcut when focus is in the canvas. Native numeric inputs retain their own keyboard behavior.
            </p>
            <p>The examples cover mouse and keyboard paths. Touch, pen and assistive-technology behavior need device-specific verification; the runtime accepts pointer input.</p>
        </app-docsectiontext>
    `
})
export class ResizeDefaultsAndCancellationDoc {}
