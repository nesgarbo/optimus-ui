import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-model-ownership-and-coordinates-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Nodes and connectors belong to a page and to a layer of that page. A <i>parentId</i> must identify a valid node without creating an ownership cycle. Structural commands keep the world placement when they reparent a node; a raw store
                update must provide consistent parent-local coordinates itself.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Space or value</th>
                            <th>Units and meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Unparented node bounds</td>
                            <td>Page-world units.</td>
                        </tr>
                        <tr>
                            <td>Parented node bounds</td>
                            <td>Local to the parent node.</td>
                        </tr>
                        <tr>
                            <td>Node label position</td>
                            <td>Node-local units.</td>
                        </tr>
                        <tr>
                            <td>Connector label position and controls</td>
                            <td>The coordinate space of the connector, including its parent.</td>
                        </tr>
                        <tr>
                            <td>Connector label <i>path.fraction</i></td>
                            <td>Fraction of the arc length of the route.</td>
                        </tr>
                        <tr>
                            <td><i>path.offset</i>, <i>tangentOffset</i></td>
                            <td>World-unit normal and tangent offsets.</td>
                        </tr>
                        <tr>
                            <td>Fixed port position</td>
                            <td>Node-local coordinates; the default port mode.</td>
                        </tr>
                        <tr>
                            <td>Dynamic port position</td>
                            <td>Normalized fractions of the effective width and height of the node.</td>
                        </tr>
                        <tr>
                            <td>Rotation</td>
                            <td>Degrees.</td>
                        </tr>
                        <tr>
                            <td>Session pointer point</td>
                            <td>Viewport-local CSS pixels.</td>
                        </tr>
                        <tr>
                            <td>Session viewport <i>x</i>, <i>y</i></td>
                            <td>CSS-pixel translation; <i>zoom</i> is a dimensionless scale.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Use <i>session.screenToWorld()</i> and <i>session.worldToScreen()</i> at the interaction boundary, and subtract the origin of the bounding rectangle of the viewport element before you pass a browser pointer to the session. The pixel
                size of an export follows the explicit scene or raster scale and is not multiplied by the device pixel ratio, and the device pixel ratio does not redefine the saved coordinates.
            </p>
            <p>
                Authored bounds, measured effective bounds and transient preview bounds are different values. A container that is sized by its children derives its scene extents without rewriting its saved bounds. Measured ports override the
                effective attachment geometry, while the model ports keep their identity and authored configuration. See <a routerLink="/diagram" fragment="geometry-and-measurement-usage" class="doc-link">Geometry and measurement</a>.
            </p>
        </app-docsectiontext>
    `
})
export class ModelOwnershipAndCoordinatesDoc {}
