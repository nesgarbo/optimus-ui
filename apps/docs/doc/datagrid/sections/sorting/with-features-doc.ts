import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'dg-sorting-with-features-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="with-features-sorting-next-to-other-features">Sorting next to other features</h3>
            <p>Filters run first, then the sort, then grouping and paging. That order answers most questions below.</p>
            <h3 id="with-features-filters">Filters</h3>
            <p>A sort applies to the rows the filters left; see <a [routerLink]="'/datagrid/filtering'" fragment="overview" class="doc-link">Filter</a>.</p>
            <h3 id="with-features-paging">Paging</h3>
            <p>The sort orders all rows, then the page is cut from them. See <a [routerLink]="'/datagrid/pagination'" fragment="with-features" class="doc-link">Pagination with other features</a>.</p>
            <h3 id="with-features-grouping">Grouping</h3>
            <p>
                Sorting works inside every group, and a sort on the grouped field orders the groups. <a [routerLink]="'/datagrid/grouping'" fragment="group-field" class="doc-link"><i>groupRowsBy</i> without group rows</a> relies on the sort to put
                equal values together.
            </p>
            <h3 id="with-features-trees">Trees</h3>
            <p>Every node sorts its own children, so a parent stays above them (<a [routerLink]="'/datagrid/tree'" fragment="sort-filter" class="doc-link">Sorting and filtering a tree</a>).</p>
            <h3 id="with-features-frozen-rows">Frozen rows</h3>
            <p>Rows frozen with <i>frozenValue</i> or <i>frozenBottomValue</i> stay where they are (<a [routerLink]="'/datagrid/frozen-rows'" fragment="overview" class="doc-link">Frozen rows</a>).</p>
            <h3 id="with-features-editing">Editing</h3>
            <p>
                An edited row moves to its new place when the edit commits. Set <i>[resortOnEdit]="false"</i> to keep it in place until the sort changes. See
                <a [routerLink]="'/datagrid/editing'" fragment="options" class="doc-link">Editing options</a>.
            </p>
            <h3 id="with-features-live-data">Live data</h3>
            <p>
                <i>liveSort</i> chooses whether rows move at once (<i>immediate</i>, the default), at most once per <i>liveSortInterval</i> (<i>deferred</i>), or only while the user is away from the grid (<i>paused</i>). See Live sort and scroll
                position.
            </p>
            <h3 id="with-features-server-side-data">Server-side data</h3>
            <p>With <i>dataMode="server"</i> or <i>"infinite"</i> the server sorts. The grid sends the sort as <i>request.sort</i> of <i>getRows</i> and aborts a replaced request through <i>request.signal</i>. See Server-side Data.</p>
            <h3 id="with-features-saved-state-and-undo">Saved state and undo</h3>
            <p>
                <i>stateKey</i> with <i>statePlugin()</i> saves the sort; <i>stateSections</i> can leave it out (<a [routerLink]="'/datagrid/more'" fragment="state-persistence" class="doc-link">State persistence</a>). In a grid given a
                <i>[history]</i>, a sort change is an undo step (<a [routerLink]="'/datagrid/editing'" fragment="undo-redo" class="doc-link">Undo and redo</a>).
            </p>
        </app-docsectiontext>
    `
})
export class DgSortingWithFeaturesDoc {}
