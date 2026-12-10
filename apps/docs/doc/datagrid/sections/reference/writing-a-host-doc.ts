import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'dg-reference-writing-a-host-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Only Angular, React and Vue hosts are shipped, and no other is announced. This page shows how they use <i>&#64;primeui/datagrid-core</i>, for someone who writes another. Nothing here is needed to use the Angular package.</p>
            <p>
                The reference host is the React adapter: its parts map one to one onto the core, and it runs them through <i>DataGridRuntime</i>. The tables describe that host by part name, because the repository files are not in the package. The
                Angular adapter makes the same core calls but arranges them differently; In the Angular adapter says how.
            </p>
            <h3 id="writing-a-host-entry-points-of-the-core">Entry points of the core</h3>
            <p>The core has no framework dependency. Everything outside the <i>/interaction</i> and <i>/views</i> entries type checks without the DOM types, and the package's type check fails when that stops being true.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Entry</th>
                            <th>What it holds</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>&#64;primeui/datagrid-core</i></td>
                            <td>The engine and <i>createDataGrid</i>, the plugins, the column model, the state and plugin types.</td>
                        </tr>
                        <tr>
                            <td><i>&#64;primeui/datagrid-core/views</i></td>
                            <td>The controllers behind the parts (<i>RowView</i>, <i>BodyController</i>, <i>CellBinding</i>, <i>DataGridScroller</i>, <i>TableLayout</i>) and <i>DataGridRuntime</i>, which ties them to one grid.</td>
                        </tr>
                        <tr>
                            <td><i>&#64;primeui/datagrid-core/interaction</i></td>
                            <td>The gestures that read and write the DOM: keyboard, pointer, clipboard, focus, column resize and reorder, row drag and fill.</td>
                        </tr>
                        <tr>
                            <td><i>&#64;primeui/datagrid-core/io</i></td>
                            <td>The CSV, XLSX and zip readers and writers behind export and import.</td>
                        </tr>
                        <tr>
                            <td><i>&#64;primeui/datagrid-core/arrow</i></td>
                            <td>The reader that turns Apache Arrow data into a columnar source.</td>
                        </tr>
                        <tr>
                            <td><i>&#64;primeui/datagrid-core/worker-source</i></td>
                            <td>The source of the worker the worker plugin starts. <i>/datagrid-worker.mjs</i> is the same worker as a built file.</td>
                        </tr>
                        <tr>
                            <td><i>&#64;primeui/datagrid-core/host</i></td>
                            <td>The helpers every host shares: the texts and the names of the controls, the structure variables, the scroll height limit and the frozen inset and viewport types. Public API, stable from 1.0.</td>
                        </tr>
                        <tr>
                            <td><i>&#64;primeui/datagrid-core/internal</i></td>
                            <td>Helpers of the Angular adapter, marked <i>&#64;internal</i>.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="writing-a-host-the-engine">The engine</h3>
            <p><i>createDataGrid</i> makes an engine that holds the rows, the columns and the plugin state, and draws nothing. A host reads rows by view index, only the ones it draws. With no plugin list it installs <i>essentials()</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Run in Node with no DOM, this prints <i>Band, Bracelet, Watch</i>.</p>
            <p>
                A host follows a state slice with <i>subscribe(slice, listener)</i> and <i>getVersion(slice)</i>; <i>onChange</i> gives one notice per batch. <i>destroy()</i> takes effect after the current microtasks, and a <i>subscribe</i> before
                then keeps the engine alive, which a remount relies on.
            </p>
            <h3 id="writing-a-host-observed-subscribe-and-snapshot">Observed: subscribe and snapshot</h3>
            <p>Seven controllers in <i>/views</i> extend <i>Observed</i>: the context menu, the column filter, the column toggle, the tool panel, the group panel, the filter builder and the set filter. <i>Observed</i> has two members.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Member</th>
                            <th>Contract</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>subscribe(listener)</i></td>
                            <td>Adds a listener and returns the function that removes it. Listeners run synchronously, once for each change.</td>
                        </tr>
                        <tr>
                            <td><i>snapshot()</i></td>
                            <td>A number that goes up by one at each change. Compare it with the last one recorded.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                That is the shape external store APIs ask for. React passes both to <i>useSyncExternalStore</i> (<i>useObserved</i> in <i>DataGrid.context.tsx</i>), Vue turns it into a ref (<i>useObserved</i> in <i>DataGrid.context.ts</i>), and
                Angular writes it to a signal (<i>_observedSignal</i> in <i>context/observed-signal.ts</i>).
            </p>
            <p>A controller takes a host object that says what it reads from the grid. This column chooser runs against a hand written host, with no framework:</p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>It prints <i>changed, version 1</i>, then <i>[ 'price' ]</i>, then <i>false</i>.</p>
            <p>
                Each controller's host interface is named after it, such as <i>DataGridColumnToggleHost</i>. <i>DataGridRuntime</i> satisfies several, so the React and Vue adapters pass <i>runtime</i> as the host, as in
                <i>new DataGridColumnToggleController(runtime)</i>, and give a small object to the rest. A host without the runtime writes every object itself.
            </p>
            <p>
                The other controllers and helpers of <i>/views</i> take narrow hosts too, so a host can use one without the whole runtime: <i>CellBindingHost</i> for <i>CellBinding</i>, <i>DataGridScrollerHost</i> for <i>DataGridScroller</i>,
                <i>TableLayoutHost</i> for <i>TableLayout</i>, <i>ColumnDragHost</i> for column resize and reorder, and <i>DataGridGroupPanelHost</i>, <i>DataGridCellEditorHost</i> and <i>DataGridRowEditorHost</i> for the group panel and the two
                editors. The Angular adapter builds some of these hosts from its own context, such as the host of the column toggle or the host of the group panel, and passes it to the core controller.
            </p>
            <p>
                The runtime has two more shapes of change. An interaction cell, such as <i>runtime.density</i>, is a function that returns the value, with <i>set</i> and <i>subscribe</i>; React passes the cell itself as both the subscribe and the
                snapshot argument. The engine's own slices go through <i>engine.subscribe</i>, which <i>useDataGridSlice</i> wraps.
            </p>
            <h3 id="writing-a-host-what-a-host-renders-and-wires">What a host renders and wires</h3>
            <p>
                With <i>DataGridRuntime</i> the host creates one runtime per grid and gives it <i>render(assign, done)</i>. <i>assign</i> changes the views; the host renders them and calls <i>done</i> before the frame is painted. React uses
                <i>flushSync</i> (<i>internal/runtime.ts</i>), Vue <i>nextTick</i>.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Part</th>
                            <th>What the host does</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Root</td>
                            <td>
                                Calls <i>runtime.declare</i> while rendering, sets <i>runtime.props</i> on each commit, calls <i>runtime.setData</i> when <i>data</i> changes, and sets <i>runtime.root</i>. It renders a polite and an assertive live
                                region and gives them to <i>runtime.liveRegion</i> and <i>runtime.alertRegion</i>.
                            </td>
                        </tr>
                        <tr>
                            <td>Lifecycle</td>
                            <td>Calls <i>runtime.connect()</i> when the root mounts and <i>runtime.disconnect()</i> when it unmounts.</td>
                        </tr>
                        <tr>
                            <td>Table container</td>
                            <td>Makes <i>new DataGridScroller(runtime, element, options)</i>, sets <i>runtime.scroller</i> and calls <i>attach()</i> and <i>detach()</i>. The scroller owns the scroll and the window of rows.</td>
                        </tr>
                        <tr>
                            <td>Table</td>
                            <td>Sets <i>runtime.table</i>.</td>
                        </tr>
                        <tr>
                            <td>Header</td>
                            <td>A header row calls <i>runtime.registerHeadRow(element)</i>. A header cell registers its column with <i>runtime.columns.register</i> and calls <i>runtime.headerChanged()</i>.</td>
                        </tr>
                        <tr>
                            <td>Body</td>
                            <td>
                                Makes <i>new BodyController(runtime.rowHost)</i>, calls <i>body.attach(zone, spacer)</i> and sets <i>runtime.body</i>. It renders <i>body.views</i> as a list keyed by <i>view.slot</i>; each item subscribes to its
                                <i>RowView</i>.
                            </td>
                        </tr>
                        <tr>
                            <td>Row</td>
                            <td>Calls <i>view.mount(element)</i>, and puts its cells in the order of <i>runtime.cellOrder</i>.</td>
                        </tr>
                        <tr>
                            <td>Cell</td>
                            <td>Makes <i>new CellBinding(runtime, view)</i>, sets its element, field and spans, and calls <i>binding.apply()</i>.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>The core writes row attributes and cell text into the elements the host gives it, so those elements must stay stable. A view moves to another row when its row leaves the window, so key the list by <i>view.slot</i>, not by row.</p>
            <p>The column menu, set filter and paginator are controllers with a host and a few elements to draw.</p>
            <h3 id="writing-a-host-the-render-contract">The render contract</h3>
            <p>
                The lifecycle of a host is <i>declare</i>, then <i>declareState</i>, then <i>connect</i>, which the root calls once the engine and the columns exist. A host that registers its columns after the root connected calls
                <i>deferStateStart()</i> before <i>connect</i> and <i>resumeStateStart()</i> once they registered; the stored state then starts after the columns synced. The host mounts the table, the scroller and the body, runs frames, and ends with
                <i>disconnect</i> and <i>destroy</i>.
            </p>
            <p>The scroller asks for an animation frame and calls <i>render(assign, done)</i>. <i>assign</i> changes the views at once; the host renders them and calls <i>done</i> before paint. Angular does both in the same call.</p>
            <p>
                The host may wait only between <i>assign</i> and <i>done</i>. No second frame starts while <i>done</i> is pending; a <i>schedule</i> or <i>renderNow</i> meanwhile runs one frame after it. A host that never calls <i>done</i> stops its
                grid's frames until the scroller detaches.
            </p>
            <p>
                The core hands out nodes and takes them back synchronously. <i>placeView(view, before)</i> of the body host has put every node of the view in the render zone when it returns, and <i>parkView(view)</i> has taken them out. The host
                keeps its own list of the nodes in step with these two calls.
            </p>
            <p>
                What a host calls on the runtime: <i>declare</i>, <i>declareState</i>, <i>connect</i>, <i>disconnect</i>, <i>destroy</i>, <i>props</i>, <i>setData</i>, <i>root</i>, <i>table</i>, <i>body</i>, <i>scroller</i>, <i>liveRegion</i>,
                <i>alertRegion</i>, <i>registerHeadRow</i>, <i>registerFootRow</i>, <i>registerColumnGroup</i>, <i>columns.register</i>, <i>columns.writeOrder</i>, <i>headerChanged</i>, <i>cellOrder</i>, <i>rowHost</i>, <i>state.apply</i> and
                <i>state.applyColumnState</i>. <i>renderTotals</i>, <i>frameDrawn</i>, <i>frameRendered</i> and <i>drawRanges</i> belong to the scroller, and a host overrides them only to observe a frame.
            </p>
            <p>
                To follow a restore of stored state, pass <i>restoring</i> and <i>restored</i> in the runtime options. <i>restored</i> runs even when the restore threw, and <i>runtime.restorePhase</i> names the step: <i>declare</i>, <i>start</i>,
                <i>apply</i>, <i>ready</i>, <i>columnState</i>, <i>snapshot</i>, or <i>null</i> outside a restore.
            </p>
            <p>A host whose DOM decides header order passes <i>writtenOrder(row)</i>. It returns the field of each header child, an empty string for a child of no column, or <i>undefined</i> for the order <i>columns.writeOrder</i> took.</p>
            <h3 id="writing-a-host-in-the-angular-adapter">In the Angular adapter</h3>
            <p>
                <i>DataGridRoot</i> creates an <i>AngularDataGridRuntime</i>, which extends <i>DataGridRuntime</i>, and the parts reach it through the root's context. It adds the footer rows and the frame hooks of its parts, and passes
                <i>restoring</i>, <i>restored</i> and <i>writtenOrder</i> in its options. <i>DataGridTableContainer</i> makes the <i>DataGridScroller</i>, <i>DataGridTbody</i> makes a <i>BodyController</i>, <i>DataGridRow</i> mounts a
                <i>RowView</i> on its element, <i>DataGridCell</i> makes a <i>CellBinding</i>, and a header cell registers its column with the root. The steps in the table are the same; the object that holds them is not.
            </p>
            <h3 id="writing-a-host-server-rendering">Server rendering</h3>
            <p>On the server a host calls <i>runtime.declare(props, read)</i> during render, with the props, header columns, header row count, client rows and first sort. The markup then counts rows and columns as the mounted grid does.</p>
            <p>The server calls no <i>connect()</i> and draws no rows, because a virtual body needs the scroll port height. <i>declare</i> works on the first call only.</p>
            <p>
                The core imports without a DOM global, which the SSR tests of the three adapters check. Keep the license check in the browser, as the adapters do.
                <a [routerLink]="'/datagrid'" fragment="server-side-rendering" class="doc-link">SSR and lifecycle</a> lists what is and is not covered.
            </p>
            <h3 id="writing-a-host-teardown">Teardown</h3>
            <p>A host gives back everything it takes.</p>
            <ul>
                <li><i>runtime.disconnect()</i> removes the engine listeners. A <i>connect()</i> before the next microtask keeps the engine; without one, the engine is destroyed.</li>
                <li><i>attach</i> on the body and the scroller has a <i>detach</i>, and a cell binding has <i>release()</i>. <i>view.mount(null)</i> lets go of a row's element.</li>
                <li><i>registerHeadRow</i>, <i>registerFootRow</i>, <i>registerColumnGroup</i> and <i>registerGroupPanel</i> return a function that removes the registration.</li>
                <li>A controller's <i>connect()</i> returns the function that stops it, and every <i>subscribe</i> returns its unsubscribe.</li>
            </ul>
            <h3 id="writing-a-host-what-is-not-stable">What is not stable</h3>
            <p>
                <i>/host</i> is public API and stable from 1.0. The <i>ɵ</i> exports of <i>/interaction</i>, <i>dataGridInternals(engine)</i> and <i>/internal</i> are for the adapters and can change, as can <i>/views</i> and <i>/interaction</i>. The
                plugin contract is at version 0 (<i>DATA_GRID_PLUGIN_API_VERSION</i>). <a [routerLink]="'/datagrid/reference'" fragment="versioning" class="doc-link">Versioning</a> lists what each release may change.
            </p>
        </app-docsectiontext>
    `
})
export class DgReferenceWritingAHostDoc {
    readonly code1: Code = {
        typescript: `import { createDataGrid } from '@primeui/datagrid-core';

const rows = [
    { id: 1, name: 'Watch', price: 65 },
    { id: 2, name: 'Band', price: 15 },
    { id: 3, name: 'Bracelet', price: 40 }
];

const engine = createDataGrid({ props: { data: rows, dataKey: 'id' } });

engine.registerColumn({ field: 'name', dataType: 'string' });
engine.registerColumn({ field: 'price', dataType: 'number' });

const stop = engine.subscribe('order', () => {
    const shown = Array.from({ length: engine.getRowCount() }, (_, index) => engine.getFormatted(index, 'name'));

    console.log(shown.join(', '));
});

engine.setSort([{ field: 'price', order: 1 }]);
stop();
engine.destroy();`
    };
    readonly code2: Code = {
        typescript: `import { createDataGrid, defaultDataGridLocaleText } from '@primeui/datagrid-core';
import { DataGridColumnToggleController } from '@primeui/datagrid-core/views';

const engine = createDataGrid({ props: { data: [{ id: 1, name: 'Watch', price: 65 }], dataKey: 'id' } });

engine.registerColumn({ field: 'name', dataType: 'string' });
engine.registerColumn({ field: 'price', dataType: 'number' });

const toggle = new DataGridColumnToggleController({
    engine,
    labels: () => defaultDataGridLocaleText,
    columnList: () => engine.columns.documentOrder().map((field) => ({ field, header: field })),
    setColumnsHidden: (fields, hidden) => fields.forEach((field) => engine.columns.setHidden(field, hidden))
});

const stop = toggle.subscribe(() => console.log('changed, version', toggle.snapshot()));

toggle.setQuery('pri');
console.log(toggle.state().shown.map((column) => column.field));

toggle.toggle(undefined, 'price');
console.log(toggle.isVisible('price'));

stop();`
    };
}
