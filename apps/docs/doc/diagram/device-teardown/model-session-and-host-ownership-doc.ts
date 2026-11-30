import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-device-teardown-ownership-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>fixture.ts</i> defines the ten stable part identities, names, roles and the assembled and exploded bounds. <i>scene.ts</i> creates ten real Diagram groups. Each group owns a child part with an embedded rectangular symbol body, so
                the hardware drawing is not clipped by the rounded corners of an ordinary card, and an attached straight connector that starts at the unique bottom-center port of that part. <i>createDiagramScene</i> supplies the callout endpoints;
                the callout SVG lives in the normal viewport world and follows the same transform as the nodes. Transparent frame nodes give explicit fit envelopes. There is no private renderer, DOM geometry adapter or substitute canvas.
            </p>
            <p>
                <i>TeardownClock</i> owns the placement amounts, the arrangement mode, the installed step, the selected identity, isolation and the housing flags. The component derives the detail from the selected identity and owns focus restoration,
                the media and visibility listeners and the feedback. Each published presentation goes through the controlled <i>store.synchronize(model, revision, transactionId)</i>. Group, child, connector, layer and port identities stay stable, and
                housing and isolation change layer visibility instead of deleting parts.
            </p>
            <p>
                The Diagram session owns selection, focus and manual navigation. The host also keeps the chosen identity while its layer is hidden. Controlled updates keep the navigation and the visible selection; a hidden selected part can leave the
                session selection while its host identity and detail remain. Editing constraints and shortcuts are disabled, controlled synchronization writes no per-frame undo history, and the page has no geometry editor or Undo action. Reset clears
                the host view and the session selection and focus, then reframes the camera.
            </p>
        </app-docsectiontext>
    `
})
export class DeviceTeardownOwnershipDoc {}
