import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-theming-tokens-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Every token is also a CSS variable on the document, named <i>--p-diagram-</i> followed by the path of the token with dots turned into hyphens. The defaults below are those of the Aura preset; the Lara, Material and Nora presets define
                the same tokens and currently carry the same values. Where a token has separate light and dark values, the Aura preset sets <i>canvas.background</i> to <i>&#123;surface.50&#125;</i> and <i>&#123;surface.950&#125;</i>,
                <i>canvas.grid.color</i> to <i>&#123;surface.400&#125;</i> and <i>&#123;surface.600&#125;</i>, <i>node.border.color</i> to <i>&#123;surface.400&#125;</i> and <i>&#123;surface.500&#125;</i>, <i>connector.color</i> to
                <i>&#123;surface.500&#125;</i> and <i>&#123;surface.400&#125;</i>, and <i>error.color</i> to <i>&#123;red.600&#125;</i> and <i>&#123;red.400&#125;</i>.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>CSS variable</th>
                            <th>Aura default</th>
                            <th>Used for</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>--p-diagram-background</i></td>
                            <td><i>&#123;content.background&#125;</i></td>
                            <td>Background of root</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-color</i></td>
                            <td><i>&#123;text.color&#125;</i></td>
                            <td>Text color of root</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-border-color</i></td>
                            <td><i>&#123;content.border.color&#125;</i></td>
                            <td>Border color of root</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-border-radius</i></td>
                            <td><i>&#123;content.border.radius&#125;</i></td>
                            <td>Border radius of root</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-height</i></td>
                            <td><i>40rem</i></td>
                            <td>Height of the editor</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-disabled-opacity</i></td>
                            <td><i>0.6</i></td>
                            <td>Opacity of root while disabled</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-font-family</i></td>
                            <td><i>inherit</i></td>
                            <td>Font family of the labels and the controls</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-invalid-border-color</i></td>
                            <td><i>&#123;form.field.invalid.border.color&#125;</i></td>
                            <td>Border color of root while invalid</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-canvas-background</i></td>
                            <td><i>&#123;surface.50&#125;</i></td>
                            <td>Background of the canvas</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-canvas-grid-color</i></td>
                            <td><i>&#123;surface.400&#125;</i></td>
                            <td>Color of the grid lines and dots</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-canvas-grid-opacity</i></td>
                            <td><i>0.3</i></td>
                            <td>Opacity of the grid</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-node-background</i></td>
                            <td><i>&#123;content.background&#125;</i></td>
                            <td>Fill of a node</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-node-border-color</i></td>
                            <td><i>&#123;surface.400&#125;</i></td>
                            <td>Outline of a node</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-node-border-width</i></td>
                            <td><i>1px</i></td>
                            <td>Outline width of a node</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-node-border-radius</i></td>
                            <td><i>14px</i></td>
                            <td>Corner radius of a rectangular card, in world units</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-node-color</i></td>
                            <td><i>&#123;text.color&#125;</i></td>
                            <td>Text color of the labels of a node</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-node-content-padding</i></td>
                            <td><i>1rem</i></td>
                            <td>Padding of the content a node template draws</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-connector-color</i></td>
                            <td><i>&#123;surface.500&#125;</i></td>
                            <td>Stroke of a connector</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-connector-width</i></td>
                            <td><i>2px</i></td>
                            <td>Stroke width of a connector</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-connector-hover-color</i></td>
                            <td><i>&#123;primary.color&#125;</i></td>
                            <td>Stroke of a connector under the pointer</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-connector-adornment-background</i></td>
                            <td><i>&#123;content.background&#125;</i></td>
                            <td>Fill of hollow decorators and adornments</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-selection-color</i></td>
                            <td><i>&#123;primary.color&#125;</i></td>
                            <td>Color of the outline, handles and marquee of the selection</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-selection-background</i></td>
                            <td><i>color-mix(in srgb, &#123;primary.color&#125;, transparent 88%)</i></td>
                            <td>Fill of the marquee</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-selection-focus-color</i></td>
                            <td><i>&#123;focus.ring.color&#125;</i></td>
                            <td>Color of the focus ring of the focused record</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-handle-background</i></td>
                            <td><i>&#123;content.background&#125;</i></td>
                            <td>Fill of a resize, rotate or connection handle</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-handle-border-color</i></td>
                            <td><i>&#123;primary.color&#125;</i></td>
                            <td>Outline of a handle</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-handle-size</i></td>
                            <td><i>10px</i></td>
                            <td>Size of a handle, in CSS pixels</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-guide-color</i></td>
                            <td><i>&#123;primary.color&#125;</i></td>
                            <td>Color of the snap guides and the previews of a drawing</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-error-color</i></td>
                            <td><i>&#123;red.600&#125;</i></td>
                            <td>Color of the feedback of an invalid connection</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-overlay-background</i></td>
                            <td><i>&#123;overlay.popover.background&#125;</i></td>
                            <td>Background of a menu, a tooltip and the inline label editor</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-overlay-border-color</i></td>
                            <td><i>&#123;overlay.popover.border.color&#125;</i></td>
                            <td>Border color of an overlay</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-overlay-border-radius</i></td>
                            <td><i>&#123;overlay.popover.border.radius&#125;</i></td>
                            <td>Border radius of an overlay</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-overlay-shadow</i></td>
                            <td><i>&#123;overlay.popover.shadow&#125;</i></td>
                            <td>Shadow of an overlay</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-overlay-padding</i></td>
                            <td><i>0.5rem</i></td>
                            <td>Padding of an overlay</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-toolbar-background</i></td>
                            <td><i>&#123;content.background&#125;</i></td>
                            <td>Background of the toolbar</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-toolbar-gap</i></td>
                            <td><i>0.5rem</i></td>
                            <td>Gap between the controls of the toolbar</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-toolbar-padding</i></td>
                            <td><i>0.5rem</i></td>
                            <td>Padding of the toolbar</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-panel-background</i></td>
                            <td><i>&#123;content.background&#125;</i></td>
                            <td>Background of a side panel</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-panel-border-color</i></td>
                            <td><i>&#123;content.border.color&#125;</i></td>
                            <td>Border color of a side panel</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-panel-width</i></td>
                            <td><i>15.75rem</i></td>
                            <td>Width of the panel at the start</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-panel-inspector-width</i></td>
                            <td><i>16.5rem</i></td>
                            <td>Width of the panel at the end</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-panel-padding</i></td>
                            <td><i>1rem</i></td>
                            <td>Padding of a panel</td>
                        </tr>
                        <tr>
                            <td><i>--p-diagram-panel-gap</i></td>
                            <td><i>1rem</i></td>
                            <td>Gap between the sections of a panel</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The grid strokes use the grid color at the grid opacity. The guide color covers the snap guides, the drawing strokes and the swimlane previews, and the selection background is the fill of the marquee. All shapes, including rectangles,
                ellipses, diamonds and symbols painted by the theme, share the node background and border tokens. Explicit saved symbol paints still take precedence.
            </p>
            <p>
                Only ordinary rectangular cards use <i>diagram.node.border.radius</i>: symbols, frames, lanes and compartment nodes keep their authored geometry. For a card the token coordinates the SVG face, the clipping of the HTML content and the
                selection outline, so set it once instead of setting the SVG <i>rx</i> and the <i>border-radius</i> of your content separately. The radius is screen presentation in world units: it does not change the saved shape, the connection
                attachment, the hit testing or the export geometry. Use a saved symbol when rounded artwork must travel with the model. Custom content can read the variable for its own border:
            </p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Put this rule in application styles so that it can reach the runtime node host, and use <i>0px</i> for square cards.</p>
        </app-docsectiontext>
    `
})
export class ThemingTokensDoc {
    code = {
        scss: `.my-diagram p-diagram-node[data-node-type='note'] {
    --p-diagram-node-border-radius: 2px;
}

.my-diagram .custom-card {
    border-radius: var(--p-diagram-node-border-radius, 8px);
}`
    };
}
