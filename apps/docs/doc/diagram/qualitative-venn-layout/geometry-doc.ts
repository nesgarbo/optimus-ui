import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-qualitative-venn-layout-geometry-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Set nodes must be unrotated plain ellipses with equal measured width and height, a diameter from 100 to 10,000 and the same diameter for every set. They have no ports and no saved annotations. Region nodes are unrotated plain
                rectangles, and measured annotations count in their full footprint. Compound units, other shapes, unequal circles and pages with connectors are rejected.
            </p>
            <p>
                Two circle centers use a separation of 1.1 radii, and three centers form an equilateral triangle with sides of 1.2 radii. The direction rotates this supported template; it does not derive intersection areas from your data. Labels are
                searched near the region centroids on a bounded grid. A crowded or narrow region fails explicitly, without resizing labels or changing membership, and a failed conservative search does not prove that every possible packing is
                impossible.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Option</th>
                            <th>Default and contract</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>venn.sets</i></td>
                            <td>Required; two or three distinct set-circle IDs.</td>
                        </tr>
                        <tr>
                            <td><i>venn.members</i></td>
                            <td>Required explicit region nodes with an <i>id</i> and the included <i>sets</i>; at most 24.</td>
                        </tr>
                        <tr>
                            <td><i>venn.padding</i></td>
                            <td>8; finite, 0 to 1,000 and less than a quarter of the circle radius.</td>
                        </tr>
                        <tr>
                            <td><i>nodeGap</i></td>
                            <td>Default 8 between member footprints; the demos pass 8 explicitly.</td>
                        </tr>
                        <tr>
                            <td><i>direction</i></td>
                            <td>Default Right; all four directions are supported.</td>
                        </tr>
                        <tr>
                            <td><i>pinnedIds</i></td>
                            <td>Empty; the pins must fit one rigid translation of the circles and the labels.</td>
                        </tr>
                        <tr>
                            <td><i>parentId</i></td>
                            <td>Optional visible expanded-container scope; fixed containment applies. Leaf units stay required.</td>
                        </tr>
                        <tr>
                            <td>Unsupported options</td>
                            <td><i>incremental</i> must be omitted, even when false. The rank gap, component packing and the mode data of other families are unsupported too.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Conflicting pins or fixed containment fail without partial positions, and a change of direction can conflict with several pins. Every measured footprint is bounded to 20,000 per dimension and the final coordinates to one billion. The
                bounded candidate search has no hard real-time guarantee, and the source caps are no latency qualification.
            </p>
        </app-docsectiontext>
    `
})
export class QualitativeVennLayoutGeometryDoc {}
