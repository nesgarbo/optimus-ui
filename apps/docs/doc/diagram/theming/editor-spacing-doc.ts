import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-theming-editor-spacing-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Token or variable</th>
                            <th>Default</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>--p-diagram-toolbar-padding</i></td>
                            <td><i>0.5rem</i></td>
                            <td>Inset of the toolbar.</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-toolbar-gap</i></td>
                            <td><i>0.5rem</i></td>
                            <td>Gap between the controls of the toolbar.</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-panel-padding</i></td>
                            <td><i>1rem</i></td>
                            <td>Inset of a panel and of its heading.</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-panel-gap</i></td>
                            <td><i>1rem</i></td>
                            <td>Separation between the sections of a panel.</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-node-content-padding</i></td>
                            <td><i>1rem</i></td>
                            <td>Inset of the content that a node template draws.</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-node-content-gap</i></td>
                            <td><i>0.25rem</i> (a fallback, not a token)</td>
                            <td>Gap between the regions of <i>DiagramNodeContentUI</i>.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>These styles apply to the HTML content of the editor parts. They do not change the saved bounds, the symbol geometry or the portable label measurements.</p>
        </app-docsectiontext>
    `
})
export class ThemingEditorSpacingDoc {}
