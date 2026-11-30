import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-styling-and-theming-choose-the-styling-layer-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Layer</th>
                            <th>Use it for</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Diagram roles</td>
                            <td>Canvas, node/connector/text colors, selection, guides, previews, overlays and shared panel spacing.</td>
                        </tr>
                        <tr>
                            <td>Public state and identity hooks</td>
                            <td>One node, one connector, selected/unavailable content or an interaction surface.</td>
                        </tr>
                        <tr>
                            <td>Node definitions and UI parts</td>
                            <td>Product content, controls, panels, typography and their composition.</td>
                        </tr>
                        <tr>
                            <td>Saved geometry and artwork</td>
                            <td>Shape type, bounds, rotation, symbol paints, labels, dash patterns and decorators.</td>
                        </tr>
                        <tr>
                            <td>Export options and adapters</td>
                            <td>Explicit portable output, including custom HTML content.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>Keep runtime geometry and editing behavior in Diagram. CSS and parts own presentation. A local theme change creates no model edit or history entry.</p>
        </app-docsectiontext>
    `
})
export class StylingAndThemingChooseTheStylingLayerDoc {}
