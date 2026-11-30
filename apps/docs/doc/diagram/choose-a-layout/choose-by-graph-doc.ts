import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-choose-a-layout-choose-by-graph-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Choose a layout from the relationships your diagram really contains. A directed process with joins needs a different placement from a rooted tree or an explicitly dated timeline. Start with a small valid graph, run on purpose, and
                inspect the result before you apply the same options to a larger model.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Graph or task</th>
                            <th>Provider and required data</th>
                            <th>Page</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Directed process, dependency graph, several roots or cycles</td>
                            <td><i>layeredDiagramLayout</i>; saved node-to-node connectors</td>
                            <td>Hierarchical Layout</td>
                        </tr>
                        <tr>
                            <td>Organization tree, one parent per child</td>
                            <td><i>treeDiagramLayout</i>; a directed forest</td>
                            <td>Tree, Mind Map and Radial Layouts</td>
                        </tr>
                        <tr>
                            <td>Rooted ideas growing on two sides</td>
                            <td><i>mindMapDiagramLayout</i>; a forest plus optional root-child <i>branchSides</i></td>
                            <td>Tree, Mind Map and Radial Layouts</td>
                        </tr>
                        <tr>
                            <td>Rooted generations on concentric rings</td>
                            <td><i>radialDiagramLayout</i>; a directed forest</td>
                            <td>Tree, Mind Map and Radial Layouts</td>
                        </tr>
                        <tr>
                            <td>Network with cycles and disconnected components</td>
                            <td><i>forceDiagramLayout</i>; the saved graph, an optional seed and pins</td>
                            <td>Force Layout</td>
                        </tr>
                        <tr>
                            <td>PERT activity dependencies</td>
                            <td>Application-owned schedule data plus <i>layeredDiagramLayout</i></td>
                            <td>PERT, Bracket and Family Layouts</td>
                        </tr>
                        <tr>
                            <td>Tournament advancement</td>
                            <td><i>bracketDiagramLayout</i>; one next match per source, one or two inputs per match, optional seed order</td>
                            <td>PERT, Bracket and Family Layouts</td>
                        </tr>
                        <tr>
                            <td>Explicit partner and child relationships</td>
                            <td><i>familyDiagramLayout</i>; union junctions and matching edges</td>
                            <td>PERT, Bracket and Family Layouts</td>
                        </tr>
                        <tr>
                            <td>Grid, timeline, alternating steps or neural layers</td>
                            <td><i>structuredDiagramLayout</i>; an explicit <i>structured.kind</i> and complete unit membership</td>
                            <td>Grid, Timeline, Serpentine and Neural Layouts</td>
                        </tr>
                        <tr>
                            <td>Expanding spiral, funnel stages or direct causes</td>
                            <td><i>specializedDiagramLayout</i>; an explicit <i>specialized.kind</i> with order or relationships</td>
                            <td>Spiral, Funnel and Fishbone Layouts</td>
                        </tr>
                        <tr>
                            <td>Two or three qualitative sets</td>
                            <td><i>vennDiagramLayout</i>; equal circle nodes and exclusive region membership</td>
                            <td>Qualitative Venn Layout</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <app-docsectiontext>
            <p>
                There is no separate PERT provider and no scheduling engine. Counts, dates, winner choices and family semantics stay application data. Venn circle areas do not represent quantities. The capabilities of a provider describe the profile
                it supports; they do not infer missing data and they do not promise that every combination of constraints fits.
            </p>
        </app-docsectiontext>
    `
})
export class ChooseALayoutChooseByGraphDoc {}
