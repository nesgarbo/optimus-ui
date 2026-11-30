import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-theming-shell-dimensions-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The shell of <i>DiagramEditorUI</i> reads a few plain CSS variables, which a wrapper can set for the editor and for the parts you place independently:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Variable</th>
                            <th>Comfortable default</th>
                            <th>Compact default</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>--diagram-editor-height</i></td>
                            <td><i>43rem</i></td>
                            <td>same</td>
                            <td>Minimum height of the shell grid.</td>
                        </tr>
                        <tr>
                            <td><i>--diagram-editor-canvas-height</i></td>
                            <td><i>27rem</i>, <i>24rem</i> in the narrow layout</td>
                            <td>same</td>
                            <td>Minimum height of the canvas track.</td>
                        </tr>
                        <tr>
                            <td><i>--diagram-panel-width</i></td>
                            <td><i>diagram.panel.width</i>, <i>15.75rem</i> in Aura</td>
                            <td><i>14rem</i></td>
                            <td>Panel at the start.</td>
                        </tr>
                        <tr>
                            <td><i>--diagram-inspector-width</i></td>
                            <td><i>diagram.panel.inspector.width</i>, <i>16.5rem</i> in Aura</td>
                            <td><i>15rem</i></td>
                            <td>Panel at the end.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The two width variables fall back to the panel tokens, so <i>diagram.panel.width</i> and <i>diagram.panel.inspector.width</i> set the comfortable widths for the whole application, while a variable on a wrapper overrides them for one
                editor. Collapsible sidebars reserve no grid track in either state: a closed panel shows an icon at the edge of the canvas and an open panel overlays the canvas with bounded, scrolling content, capped to the available width. Panels
                that are not collapsible keep their docked tracks. The compact density sets its own fallbacks, so target the editor element to replace them, with enough selector specificity:
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                <i>DiagramEditorUI.density</i> defaults to <i>'comfortable'</i> and <i>dir</i> to <i>'ltr'</i>. The logical CSS properties flip the placement of the shell in RTL and do not mirror the saved geometry or substitute a layout direction.
                For panels that are not collapsible, container queries move the end panel below the canvas and then stack the start panel, the canvas and the end panel; collapsible panels stay bounded overlays at narrow widths. The actual content and
                the zoom decide the readability, and the density does not resize the nodes. The exact bindings and projection of the parts are in <a routerLink="/diagram" fragment="copied-ui-parts-usage" class="doc-link">UI Parts</a>.
            </p>
        </app-docsectiontext>
    `
})
export class ThemingShellDimensionsDoc {
    code = {
        scss: `p-diagram-editor-ui.review-editor[data-density='compact'] {
    --diagram-panel-width: 16rem;
    --diagram-inspector-width: 18rem;
}`
    };
}
