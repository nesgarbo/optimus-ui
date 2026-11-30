import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-laser-lab-supplies-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The bench and all optical objects are ordinary Diagram nodes, and custom node content draws the original emitter, mirror, checkpoint, blocker and receiver artwork. The root supplies selection, corner rotation, navigation, the edit
                policy and one store and session history. Every accepted rotation uses
                <i>session.edit(&#123; kind: 'rotate', degrees &#125;, [mirrorId])</i>; an exact angle subtracts the current saved local rotation of the mirror. A pointer gesture previews its transform and commits one edit on release.
            </p>
            <p>
                The host turns the local geometry of <i>root.scene()</i> into world points with the published transform matrix. The solver intersects finite mirror segments, reflects the ray, checks the circular gates and the receiver, and stops at
                an opaque blocker or at the bench boundary. The beam SVG is projected inside the world of the Diagram viewport, so the same pan and zoom transform keeps artwork and beam aligned. No internal DOM geometry, connector routing or external
                physics engine is involved.
            </p>
            <p>
                The model is finite and educational on purpose: two-sided, zero-thickness mirrors, circular checkpoints, opaque polygon blockers and at most 24 segments. Collinear rays graze and do not reflect, and a receiver hit needs every
                checkpoint. A boundary exit, a blocked ray, a receiver reached with missed checkpoints and an exhausted segment budget each have their own feedback. The demo does not simulate optical materials, beam splitting or the physics of light.
            </p>
        </app-docsectiontext>
    `
})
export class LaserLabSuppliesDoc {}
