import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-geometry-and-measurement-read-the-appropriate-bounds-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Value</th>
                            <th>Coordinates / ownership</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Saved <i>node.bounds</i></td>
                            <td>Parent-local authored position and size</td>
                        </tr>
                        <tr>
                            <td>Scene <i>localBounds</i></td>
                            <td>Projected local body, including content or container-derived size</td>
                        </tr>
                        <tr>
                            <td>Scene <i>transform</i></td>
                            <td>Local-to-world affine matrix</td>
                        </tr>
                        <tr>
                            <td>Scene <i>worldBounds</i></td>
                            <td>Axis-aligned world extent; a rotated body's width is not its local width</td>
                        </tr>
                        <tr>
                            <td>Scene <i>sizeSource</i></td>
                            <td><i>model</i>, <i>measurement</i> or <i>preview</i></td>
                        </tr>
                        <tr>
                            <td>Scene port <i>layoutPosition</i></td>
                            <td>Configured node-local position before DOM measurement overrides</td>
                        </tr>
                        <tr>
                            <td>Scene port <i>position</i></td>
                            <td>Effective world anchor, including DOM measurement when present</td>
                        </tr>
                        <tr>
                            <td>Viewport screen point</td>
                            <td>Viewport-local CSS pixels; use session screen/world conversion</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>Move commands take world deltas; editing a nested local coordinate requires conversion through its owner. See Containers and Rotate. Do not persist a DOM bounding rectangle as authored parent-local bounds.</p>
            <p><strong>Convert an application pointer</strong></p>
            <p>
                For an application-owned pointer action, convert client coordinates to the viewport's local CSS-pixel coordinate system. The runtime uses the inverse rendered 2D screen transform, including CSS translation, scaling, rotation and skew.
                An axis-aligned bounding rectangle does not contain enough information to invert a rotated or skewed viewport.
            </p>
            <p>
                Use an equivalent inverse transform for your application's input layer. Pass the viewport-local point to <i>root.session().screenToWorld(point)</i> to obtain page-world coordinates; <i>worldToScreen(point)</i> performs the inverse. Do
                not multiply either point by device pixel ratio. A nested node still needs its owner's inverse transform before a world position becomes saved local bounds. Use <i>reveal(id)</i> or <i>fit([id])</i> to navigate to the resulting
                record; those actions change the camera rather than its saved position.
            </p>
        </app-docsectiontext>
    `
})
export class GeometryAndMeasurementReadTheAppropriateBoundsDoc {}
