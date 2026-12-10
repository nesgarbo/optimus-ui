import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'dg-reference-performance-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="performance-how-it-is-measured">How it is measured</h3>
            <p>This page gives the engine numbers of the grid, measured in Node, and the browser numbers of the Angular grid, measured in Chromium.</p>
            <p>
                Browser numbers come from a harness that drives Chromium through Playwright and the DevTools protocol. A page is built for production, loaded, and scrolled by a script. The harness records frame times, a trace of the main thread, long
                animation frames and the heap.
            </p>
            <ul>
                <li>Chromium headless shell 153, CPU throttled 4x, a 1440 by 900 viewport, rows of 40 pixels.</li>
                <li>Ten runs per number plus one warmup. With ten runs the p95 is the worst run.</li>
                <li>
                    Scroll cost is compared with a floor: a plain JavaScript grid with the same rows, cells, CSS and row window that moves only the rows that enter and leaves the others alone. It is measured right before and right after the grid in
                    the same session. The floor ratio below is the grid's main-thread time per frame (the p95 of the frames that render) divided by the floor's, so 1.2 means 20 percent more work than the floor. Absolute milliseconds depend on the
                    machine and are not used as a budget.
                </li>
                <li>Engine numbers (sorting, filtering, grouping) are also measured in Node, which has no frame to hide behind.</li>
            </ul>
            <p>
                The browser numbers on this page were measured in October 2026 on a laptop that was also running other work. Every scenario ran between two floors, each run started below a load average of 6, and a failing case was measured twice.
                Compare the ratios and orders of magnitude; the last digit changes from run to run.
            </p>
            <h3 id="performance-budgets-and-results">Budgets and results</h3>
            <p>The letters in the scroll row name the scenarios listed under Scrolling against the floor: A and B have 20 columns, D has cells with content and H has 1,000 columns.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>What</th>
                            <th>Budget</th>
                            <th>Measured</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>First render, 20 columns, 100,000 rows</td>
                            <td>under 300 ms</td>
                            <td>68 ms median, 72 ms worst of ten</td>
                        </tr>
                        <tr>
                            <td>First render, 20 columns, 1,000,000 rows</td>
                            <td>under 600 ms</td>
                            <td>66 ms median, 92 ms worst of ten</td>
                        </tr>
                        <tr>
                            <td>First render, 1,000 columns</td>
                            <td>none set</td>
                            <td>116 ms median at 100,000 rows, 141 ms at 1,000,000</td>
                        </tr>
                        <tr>
                            <td>First render, 10,000,000 rows, columnar</td>
                            <td>under 600 ms</td>
                            <td>147 ms median, 396 ms worst of ten</td>
                        </tr>
                        <tr>
                            <td>Scroll frame, frame p95 and dropped frames</td>
                            <td>within 17.7 ms, at most 2 in a row</td>
                            <td>met at 100,000 rows by every scenario but D; at 1,000,000 A, B, D and H miss it (3 to 12 in a row)</td>
                        </tr>
                        <tr>
                            <td>Forced synchronous layout while scrolling</td>
                            <td>0</td>
                            <td>0 in every run of every scenario</td>
                        </tr>
                        <tr>
                            <td>Layout and paint per frame</td>
                            <td>at most 1 each</td>
                            <td>1 and 1</td>
                        </tr>
                        <tr>
                            <td>Sort, numeric, engine alone</td>
                            <td>15 ms at 100k, 150 ms at 1M</td>
                            <td>10.95 ms at 100k and 104 ms at 1M in the browser; 24 ms at 1M in Node</td>
                        </tr>
                        <tr>
                            <td>Sort, numeric, click to painted rows</td>
                            <td>engine plus one frame</td>
                            <td>34 ms at 100k (11 ms engine, 23 ms frame)</td>
                        </tr>
                        <tr>
                            <td>Sort, text, 1,000,000 rows</td>
                            <td>under 300 ms</td>
                            <td>59 ms engine in the browser; 108 ms in Node with 1M distinct values</td>
                        </tr>
                        <tr>
                            <td>Heap after 20 mount and unmount cycles</td>
                            <td>within 5 percent of the start</td>
                            <td>+0.63 MB at 100k rows, +0.59 MB at 1M, +1.37 MB at 10M</td>
                        </tr>
                        <tr>
                            <td>Heap over 30 minutes of a live stream</td>
                            <td>no growth beyond noise</td>
                            <td>20.3 to 20.5 MB at 2,000 updates a second, 0.008 MB a minute</td>
                        </tr>
                        <tr>
                            <td>Angular entry, a plain grid, gzipped</td>
                            <td>at most 161.3 KB</td>
                            <td>161.1 KB (164,986 bytes) through real AOT; 11.3 KB more with <i>DataGridModule</i> than with <i>DataGridParts</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>The entry size row is measured on the production bundle, minified and gzipped. <a [routerLink]="'/datagrid/reference'" fragment="tree-shaking" class="doc-link">Tree shaking</a> shows what each plugin adds to them.</p>
            <h3 id="performance-engine-budgets-and-results">Engine budgets and results</h3>
            <p>The engine numbers below come from one run of the core in Node on November 23, 2026; the core is the same under every framework, so all three pages carry this table.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>What</th>
                            <th>Budget</th>
                            <th>Median on the core</th>
                            <th>p95</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Sort, numeric, 1,000,000 rows</td>
                            <td>150 ms</td>
                            <td>21 ms (integers), 47 ms (float)</td>
                            <td>54 ms, 126 ms</td>
                        </tr>
                        <tr>
                            <td>Sort, text, 1,000,000 rows</td>
                            <td>300 ms</td>
                            <td>69 ms with few distinct values, 52 ms with 1M</td>
                            <td>412 ms, 140 ms</td>
                        </tr>
                        <tr>
                            <td>Multi-sort, three columns, 1,000,000 rows</td>
                            <td>400 ms</td>
                            <td>230 ms</td>
                            <td>360 ms</td>
                        </tr>
                        <tr>
                            <td>Filter, text contains, 1,000,000 rows</td>
                            <td>120 ms</td>
                            <td>3.3 ms</td>
                            <td>11 ms</td>
                        </tr>
                        <tr>
                            <td>Filter, incremental narrowing</td>
                            <td>30 ms</td>
                            <td>2.1 ms</td>
                            <td>16 ms</td>
                        </tr>
                        <tr>
                            <td>Filter, number range, 1,000,000 rows</td>
                            <td>40 ms</td>
                            <td>1.2 ms</td>
                            <td>18 ms</td>
                        </tr>
                        <tr>
                            <td>Group by one field, 1,000,000 rows</td>
                            <td>120 ms</td>
                            <td>28 ms</td>
                            <td>46 ms</td>
                        </tr>
                        <tr>
                            <td>Group by three fields, 1,000,000 rows</td>
                            <td>300 ms</td>
                            <td>111 ms</td>
                            <td>234 ms</td>
                        </tr>
                        <tr>
                            <td>Open a group of 250,000 rows</td>
                            <td>16 ms</td>
                            <td>0.14 ms</td>
                            <td>1.9 ms</td>
                        </tr>
                        <tr>
                            <td>Build a tree of 1,000,000 rows</td>
                            <td>400 ms</td>
                            <td>267 ms</td>
                            <td>658 ms</td>
                        </tr>
                        <tr>
                            <td>Cell edit commit, 1,000,000 rows</td>
                            <td>16 ms</td>
                            <td>5.1 to 7.9 ms, by the sort and filter in place</td>
                            <td>6.7 to 20 ms</td>
                        </tr>
                        <tr>
                            <td>Follow a new array, 1,000,000 rows</td>
                            <td>4.2 ms</td>
                            <td>3.2 ms for one changed row, 6.6 ms when it moves in the sort</td>
                            <td>11 ms, 12 ms</td>
                        </tr>
                        <tr>
                            <td>Paste 10,000 cells, then undo</td>
                            <td>100 ms, 16 ms</td>
                            <td>21 ms, then 19 ms</td>
                            <td>86 ms, 35 ms</td>
                        </tr>
                        <tr>
                            <td>Core, <i>createDataGrid</i>, minified and gzipped</td>
                            <td>at most 44.3 KB</td>
                            <td>not timed</td>
                            <td>44.2 KB (45,234 bytes)</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Two medians are over their budget in this run: following a new array when the changed row moves in the sort (6.6 ms against 4.2 ms) and the undo of 10,000 cells (19 ms against 16 ms). The p95 of a text sort with few distinct values,
                of the tree, of the cell edit commit under a sort and of following a new array went past the budget too, under the load above.
            </p>
            <p>
                The rows that follow a new array time the grid's part, from the new array to the next row order. Making that array with <i>applyCellChanges</i> over a million rows took 16 ms more for one changed row, and 0.9 ms when its fourth
                argument is <i>(key) =&gt; engine.rowOfKey(key)</i>, with <i>engine</i> from the root's handle.
            </p>
            <h3 id="performance-first-use-and-repeat">First use and repeat</h3>
            <p>
                The sort, filter and group rows above time an operation the grid has done before on the same column: a sort that is turned around, a filter term it has already seen. The first use of a column costs more, because the grid builds the
                typed copy of the column it works on and, for text, the order of its distinct values.
            </p>
            <p>In the same run, the first text sort of 1,000,000 rows took 140 ms with few distinct values and 434 ms with a million, and the first grouping by one field took 263 ms.</p>
            <p>
                For a text column in which nearly every value is different, and for any sort that has to stay off the main thread, add the <a [routerLink]="'/datagrid/large-data'" fragment="worker" class="doc-link">worker plugin</a>, which sorts off
                the main thread, or sort on the server.
            </p>
            <p>
                At 1,000,000 rows the longest scroll frames are full garbage collections of 90 to 115 ms; the floor, which keeps no row objects, has none. Scenario D misses the frame budget at both sizes, and so does its floor: forty cells by twenty
                rows with content take 33 to 50 ms a jump step at 4x CPU throttle.
            </p>
            <h3 id="performance-scrolling-against-the-floor">Scrolling against the floor</h3>
            <p>
                Each row is the ratio of the grid's main-thread work per frame (p95 of the frames that render, median of ten runs) to the floor's, for a jump profile (2,000 px every 100 ms) and a smooth profile (120 px every 16 ms). Where a case was
                measured twice both readings are given.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Scenario</th>
                            <th>Limit</th>
                            <th>Jump, 100k / 1M</th>
                            <th>Smooth, 100k / 1M</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>A: 20 columns of childless cells</td>
                            <td>1.25</td>
                            <td>1.29 and 1.30 / 1.13</td>
                            <td>1.04 and 0.94 / 1.05</td>
                        </tr>
                        <tr>
                            <td>B: 20 columns of cells with content</td>
                            <td>1.5</td>
                            <td>1.43 and 1.31 / 1.29</td>
                            <td>1.16 and 0.95 / 1.01</td>
                        </tr>
                        <tr>
                            <td>D: 40 columns, 20 rows in view, all content</td>
                            <td>1.5</td>
                            <td>1.22 / 1.16</td>
                            <td>1.18 / 1.15</td>
                        </tr>
                        <tr>
                            <td>H: 1,000 columns, vertical scroll</td>
                            <td>1.25</td>
                            <td>1.09 / 1.19</td>
                            <td>0.94 / 1.18</td>
                        </tr>
                        <tr>
                            <td>H: 1,000 columns, horizontal scroll</td>
                            <td>1.25</td>
                            <td>not bounded</td>
                            <td>1.07 / 1.11</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Against this floor, a separate measure from the frame budget above, A misses its limit on the jump profile at 100,000 rows. H vertical at 1,000,000 rows read between 1.09 and 1.59 across runs. On a horizontal jump the grid does less
                work than this floor (0.83 to 0.95), so the floor bounds nothing there.
            </p>
            <p>
                The per-frame ratio hides part of the cost: over a whole smooth scroll the grid does 1.17 to 1.39 times the floor's work. The largest parts are rows moved by detaching and inserting their views, and template queries that Angular
                collects again after every move. Every run had 0 forced layouts and at most one layout and one paint per frame.
            </p>
            <p>
                At ten million rows from a columnar source the jump profile cost 1.05 times the floor's work per frame and the smooth profile 1.08, with at most one dropped frame in a row; the first render took 147 ms (396 ms in the worst of ten).
                Sorting a number column in the worker took 303 to 451 ms, a text column 164 to 222 ms, a filter 53 to 72 ms, with no long task on the main thread.
            </p>
            <p>
                Interactions, 10 runs at 4x with a load average of 4 to 9: a sort click to painted rows 33 ms at 100,000 rows and 134 to 162 ms at 1,000,000; select all 0.1 ms in the engine; a range drag at an active p95 of 9 ms per frame; a resize
                drag at 0.71 times its plain list floor and a reorder drag at 0.8 to 1.0 times, both with frame p95 at 16.8 ms; freezing a column one frame of 13 ms, hiding one of 14 ms.
            </p>
            <h3 id="performance-ten-million-rows">Ten million rows</h3>
            <p>
                The same operations at 10,000,000 rows, measured on the core in Node 22.23.0 on an Apple M1 Pro (10 cores, 16 GB) in November 2026, five runs each, median. The machine was running other work, so the slower runs are noisier than the
                medians.
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Operation</th>
                            <th>Object rows</th>
                            <th>Columnar source</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Sort, integer</td>
                            <td>350 ms</td>
                            <td>473 ms</td>
                        </tr>
                        <tr>
                            <td>Sort, decimal</td>
                            <td>564 ms</td>
                            <td>841 ms</td>
                        </tr>
                        <tr>
                            <td>Sort, date</td>
                            <td>629 ms</td>
                            <td>870 ms</td>
                        </tr>
                        <tr>
                            <td>Sort, text, a few values</td>
                            <td>615 ms</td>
                            <td>899 ms</td>
                        </tr>
                        <tr>
                            <td>Sort, text, mostly distinct</td>
                            <td>586 ms</td>
                            <td>1,278 ms</td>
                        </tr>
                        <tr>
                            <td>Sort, three columns</td>
                            <td>3,914 ms</td>
                            <td>6,759 ms</td>
                        </tr>
                        <tr>
                            <td>Filter, text contains</td>
                            <td>73 ms</td>
                            <td>87 ms</td>
                        </tr>
                        <tr>
                            <td>Filter, incremental narrowing</td>
                            <td>55 ms</td>
                            <td>47 ms</td>
                        </tr>
                        <tr>
                            <td>Filter, number range</td>
                            <td>94 ms</td>
                            <td>27 ms</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The first sort of a text column also builds its order of values: 1.1 seconds for a few distinct values and 2.5 seconds for mostly distinct ones, with object rows. At this size a sort takes longer than a frame, so a grid of ten million
                rows adds the <a [routerLink]="'/datagrid/large-data'" fragment="worker" class="doc-link">worker plugin</a>, which keeps the page responsive while the sort runs, or sorts on the server. Filtering stays under a tenth of a second.
            </p>
            <h3 id="performance-what-a-scroll-frame-does">What a scroll frame does</h3>
            <p>
                Only the rows on screen exist. A scroll takes one passive listener and one animation frame: the grid maps the scroll position to rows, gives the elements of rows that left to the rows that entered, and writes only the values that
                changed. For very tall data the mapping is scaled, so the scroll bar still reaches every row.
            </p>
            <ul>
                <li><strong>Read, then write.</strong> Nothing reads layout after a write in a scroll frame. Measurement happens at mount and in a resize observer.</li>
                <li><strong>Rows own their column tracks.</strong> Each row is a CSS grid with its track list written on the row itself.</li>
                <li><strong>Cells are reused.</strong> A column that stays on screen keeps its cell, and a column that enters takes the cell of one that left.</li>
                <li>The rows sit in one element moved with <i>translate3d</i>, in normal flow and row order.</li>
                <li>A cell with content is a component and costs up to 15 percent more per scroll step than a childless cell.</li>
            </ul>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Work</th>
                            <th>Where</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Mapping a scroll to rows, writing rows</td>
                            <td>The main thread, in one animation frame</td>
                        </tr>
                        <tr>
                            <td>Sort, filter and group under 200,000 rows</td>
                            <td>The main thread, in the same call, in a few milliseconds</td>
                        </tr>
                        <tr>
                            <td>Sort, filter and group over the worker threshold</td>
                            <td>A worker, in slices; the previous rows stay on screen and the table is <i>aria-busy</i></td>
                        </tr>
                        <tr>
                            <td>A user comparator or a custom filter function</td>
                            <td>The main thread, in slices, because functions cannot move to a worker</td>
                        </tr>
                        <tr>
                            <td>Rows from a server</td>
                            <td><i>getRows</i> of the data source, with an abort signal; the grid caches blocks</td>
                        </tr>
                        <tr>
                            <td>Export</td>
                            <td>The main thread in slices of 8 ms; the workbook is deflated with <i>CompressionStream</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="performance-what-makes-a-grid-fast">What makes a grid fast</h3>
            <p>These rules come from the measurements above. The <a [routerLink]="'/datagrid'" fragment="llms" class="doc-link">skill file</a> lists them as patterns to avoid.</p>
            <ul>
                <li>
                    <strong>Childless cells.</strong> <i>&lt;p-data-grid-cell field="price" /&gt;</i> writes one text node. A cell with content cost up to 15 percent more per jump step in these measurements. Write childless cells and give only the
                    exceptions content, in a <i>&#64;switch (field)</i> inside the <i>grid.renderedColumns()</i> loop.
                </li>
                <li>
                    <strong>Many columns.</strong> More than 50 explicit <i>p-data-grid-cell</i> elements in one row create a component per cell. Loop <i>grid.renderedColumns()</i> with <i>track $index</i>: it holds only the columns in the window,
                    and a window move hands existing cells to the entering columns.
                </li>
                <li>
                    <strong>Formatters once.</strong> Create an <i>Intl.NumberFormat</i> or <i>Intl.DateTimeFormat</i> once, as a class field. Building one in a function that runs for every cell, or calling <i>toLocaleString</i> with options there,
                    costs a formatter per cell.
                </li>
                <li><strong>No per-row requests.</strong> Load what a row needs before the grid. A request in the row template runs for every row that scrolls in.</li>
                <li><strong>No shadows on cells.</strong> <i>box-shadow</i>, <i>filter</i> and <i>will-change</i> on a cell or a row force a paint of every cell that scrolls. The grid already keeps one compositor layer for the rows.</li>
                <li>
                    <strong>No measuring in scroll listeners.</strong> Reading <i>getBoundingClientRect</i> or <i>offsetHeight</i> in a scroll handler forces a layout on every event. Store <i>scrollTop</i> and read and write once in an animation
                    frame.
                </li>
                <li><strong>Typed columns for big data.</strong> A <i>ColumnarSource</i> costs 20 bytes a row for five columns, sorts as integers and filters from bit sets. Rows as objects work up to a few hundred thousand.</li>
                <li>
                    <strong>A worker for the big ones.</strong> From 200,000 rows add <i>dataGridWorker()</i>. A user comparator or a custom filter function still runs on the main thread, in slices, so prefer a typed column and a <i>valueGetter</i>.
                </li>
                <li><strong>Keep row proxies out of the application state.</strong> On a columnar grid the row object in a template is a proxy that is reused for another row once its row leaves the window. Keep <i>item.toObject()</i>.</li>
            </ul>
            <h3 id="performance-dom-size">DOM size</h3>
            <p>
                The <a [routerLink]="'/datagrid'" fragment="data-grid-ui" class="doc-link">ready-made grid</a> in its default preset draws one element for a body cell that shows text, and one more for each row around its cells. A sortable header cell
                takes 14 elements: the cell, the sort wrapper and its button, the title, the icon wrapper, and three sort icons of two elements each, each in its own indicator.
            </p>
            <p>
                The rest of the grid, from the table container to the live regions and the sticky scrollbar, takes at most 14 elements. Rows and columns outside the window are not in the DOM: the grid keeps the visible rows plus 4 on each side, and
                the visible columns plus 2 on each side.
            </p>
            <p>A grid of 50 rows and 35 columns with all of them in the window holds at most 2,304 elements under its root: 1,800 for the body, 490 for the header and 14 for the rest.</p>
            <h3 id="performance-live-data">Live data</h3>
            <p>A stream goes through <i>applyTransactionAsync</i>, which applies everything queued in a frame as one pass.</p>
            <ul>
                <li>Without scrolling, 10,000 rows a second leave 0.6 to 1.3 percent of frames over budget at 4x throttle.</li>
                <li>Transactions of 1,000 rows on 1,000,000 sorted rows take 7 to 22 ms at p95. Nine of the twelve cases measured are within the 16 ms budget; the others take 17 to 26 ms.</li>
                <li>
                    A flash on the sorted column at 16 ms batches rewrites half the window each frame. Use <i>liveSort="deferred"</i> for such a feed, and see <a [routerLink]="'/datagrid/live-data'" fragment="overview" class="doc-link">Live data</a>.
                </li>
            </ul>
            <h3 id="performance-measure-a-grid-in-an-application">Measure a grid in an application</h3>
            <p>The numbers above are for the grids described on this page. An application's grid depends on its cells, so measure it the same way:</p>
            <ul>
                <li>Build for production. A development build of Angular runs checks that a production build does not.</li>
                <li>In Chrome DevTools, record the Performance panel while scrolling, sorting or typing in a filter, with the CPU throttled 4x. Tasks longer than 50 ms and dropped frames show in the recording.</li>
                <li>Read the heap in the Memory panel after a forced garbage collection, once before the grid is on the page and once after.</li>
                <li>Compare against a page with the same number of plain rows and no grid. The difference is the grid's cost; the rest belongs to the page.</li>
            </ul>
            <h3 id="performance-memory-the-engine-keeps">Memory the engine keeps</h3>
            <ul>
                <li>After a sort of up to 1,000,000 rows the engine keeps about 24 MB of working arrays for the next sort. Every grid on the page shares them, and they stay after the last grid is gone.</li>
                <li>The browser numbers are from Chromium only. The measurements read frames and long tasks through the DevTools protocol, which Firefox and Safari do not offer.</li>
                <li>A p95 of frame deltas cannot be below 16.7 ms even on an idle page, so frame budgets allow one millisecond of jitter and count dropped frames in a row.</li>
                <li>Tracing slows a page down. Trace numbers are for finding the cause of a miss and are not budget numbers.</li>
                <li>At 4x CPU throttle the floor itself needs 14 to 47 ms of main-thread work per rendered frame, so no absolute per-frame budget below that can be met; the budget is the ratio.</li>
                <li>The XLSX writer runs on the main thread in slices of 8 ms. A workbook of a million rows blocks no frame, and it takes as long as the slicing makes it.</li>
                <li>The worker's own memory is not measured here.</li>
                <li>
                    Safari on macOS pauses a page once for about 200 ms when the page first uses more than about 1 GB of memory, while WebKit frees memory. The browser causes this pause, and it happens once per tab. Ten million rows of eight columns
                    sit just under that line, so their first sort crosses it. The browser tests cross it on purpose before they time anything.
                </li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgReferencePerformanceDoc {}
