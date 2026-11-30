import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-rack-builder-discrete-placement-and-ownership-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Both cabinets are locked Diagram frames. Each module is a symbol node created with <i>createDiagramSymbolNode</i> from one of four original definitions in a symbol registry. The port panels, vents, drive faces, sockets, rails and unit
                numbers are authored vector geometry. There are no connectors, background images or private DOM adapters.
            </p>
            <p>
                One store owns the module IDs, the kind, rack and starting-unit metadata and the final bounds. A pure placement helper checks the whole occupied interval and ignores only the old interval of the moved device. A valid placement, move,
                removal or reset is one <i>store.transact</i> command, and a <i>beforeTransaction</i> guard validates every saved assignment against bounds and collisions before each commit, including history replay. Occupancy and rated draw are
                derived from the current snapshot, never from a second map.
            </p>
            <p>
                Pointer state belongs to the host. A five-pixel threshold separates a click from a drag, and <i>session.screenToWorld</i> projects the captured pointer through the current pan and zoom. The pointer denotes the lowest unit, so a 4U
                module dropped at U12 occupies U12 to U15. Overflow is never clamped and a neighboring free interval is never chosen silently. Escape, a cancelled pointer and a release outside the rack clear the drag without writing.
            </p>
            <p>
                The built-in free movement, resizing, rotation, deletion, duplication and structure shortcuts are disabled, because the built-in gesture only edits bounds and could not save the rack metadata. The session owns selection, focus, pan
                and zoom; the palette, the candidate, the capacity preset and the feedback are host state.
            </p>
        </app-docsectiontext>
    `
})
export class RackBuilderDiscretePlacementAndOwnershipDoc {}
