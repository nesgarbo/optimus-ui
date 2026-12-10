import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';
import { DgFeaturesPluginsCommandsDemo } from '../../demos/features-plugins-commands-demo';
import { DgFeaturesPluginsContributionsDemo } from '../../demos/features-plugins-contributions-demo';

@Component({
    selector: 'dg-reference-plugins-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode, RouterLink, DgFeaturesPluginsCommandsDemo, DgFeaturesPluginsContributionsDemo],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <h3 id="plugins-choose-the-plugins">Choose the plugins</h3>
            <p>Sorting, filtering and selection come with every grid. Every other feature is a plugin: pass the ones the grid uses to the root's <i>plugins</i> input.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Keep the list in a field of the class. The root reads it once, when the grid is created. A later change to the plugin names is not applied, and the grid logs <i>DataGrid error 129</i>; so does a list bound after something read the
                root's engine before the inputs were set.
            </p>
            <p>To change the plugins of a grid on screen, make a new grid: put it in an <i>&#64;if</i> or an <i>&#64;for</i> with a <i>track</i> expression that changes with the list.</p>
            <p>One list can go to any number of grids, because each grid makes its own state from it.</p>
            <p>Editing is a plugin of its own, <i>editingPlugin()</i>, so a grid that only shows data does not carry it. Every other feature costs nothing until its plugin is in the list.</p>
            <p>
                An input or method used without its plugin does nothing. The grid logs one <i>console.error</i> per missing plugin, naming the line to add, such as <i>[plugins]="plugins"</i> with <i>plugins = [paginationPlugin()]</i>. The method
                returns its empty result (<i>false</i>, <i>null</i> or a skipped transaction) and does not throw.
            </p>
            <p>The <i>grid.engine</i> is stricter: its <i>applyTransaction</i> throws an error that names the missing plugin.</p>
            <p>A plugin takes its options from its factory, <i>groupPlugin(&#123; footers: true &#125;)</i>, or as a pair, <i>[historyPlugin(), &#123; historyLimit: 20 &#125;]</i>. When both are given, the pair wins.</p>
            <p>
                <i>pluginEntry(historyPlugin(), &#123; historyLimit: 20 &#125;)</i> builds the same pair with its options type checked. A list that holds a plain pair needs the type <i>DataGridPluginEntry[]</i>, or TypeScript widens the pair to an
                array.
            </p>
            <p>To change the options of a default plugin, add it again with its options, such as <i>filterPlugin(&#123; ... &#125;)</i>; it replaces the default. Any other second plugin that writes the same slice is left out and reported.</p>
            <h4>A list for every grid of a component</h4>
            <p>
                <i>provideDataGridPlugins</i> gives every grid below a component its plugins, on top of sorting, filtering and selection. Use it for a list the whole application shares, or for a plugin that needs a service: the factory runs once for
                each grid, in the injection context of the root, so it can <i>inject()</i>.
            </p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The root's <i>plugins</i> input adds to that list too.</p>
            <h3 id="plugins-the-plugins">The plugins</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Plugin</th>
                            <th>Built in</th>
                            <th>Stage</th>
                            <th>Data modes</th>
                            <th>Conflicts with</th>
                            <th>Adds</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>sortPlugin()</i></td>
                            <td>yes</td>
                            <td>sort</td>
                            <td>client, server, infinite</td>
                            <td></td>
                            <td>Single and multi sort, <i>aria-sort</i>, the sort announcements</td>
                        </tr>
                        <tr>
                            <td><i>filterPlugin(options)</i></td>
                            <td>yes</td>
                            <td>filter</td>
                            <td>client, server, infinite</td>
                            <td></td>
                            <td>Column filters with match modes, the global filter</td>
                        </tr>
                        <tr>
                            <td><i>selectionPlugin()</i></td>
                            <td>yes</td>
                            <td>none</td>
                            <td>client, server, infinite</td>
                            <td></td>
                            <td>Row, cell and range selection, select all</td>
                        </tr>
                        <tr>
                            <td><i>editingPlugin()</i></td>
                            <td>no</td>
                            <td>none</td>
                            <td>client, server, infinite</td>
                            <td></td>
                            <td>Cell and row editing, validation, paste and fill</td>
                        </tr>
                        <tr>
                            <td><i>historyPlugin()</i></td>
                            <td>no</td>
                            <td>none</td>
                            <td>client, server, infinite</td>
                            <td></td>
                            <td>Undo and redo, one entry for a paste; the commands <i>history.undo</i> and <i>history.redo</i></td>
                        </tr>
                        <tr>
                            <td><i>changesPlugin()</i></td>
                            <td>no</td>
                            <td>none</td>
                            <td>client, server, infinite</td>
                            <td></td>
                            <td>The cells changed since the data was saved, marked in the cells; <i>getChanges</i>, <i>revertChanges</i> and <i>acceptChanges</i></td>
                        </tr>
                        <tr>
                            <td><i>commandsPlugin(options)</i></td>
                            <td>no</td>
                            <td>none</td>
                            <td>client, server, infinite</td>
                            <td></td>
                            <td>Every feature as a named command with arguments: <i>executeCommand('sort.toggle', &#123; field &#125;)</i>, <i>list()</i> for a palette or a model</td>
                        </tr>
                        <tr>
                            <td><i>groupPlugin(options)</i></td>
                            <td>no</td>
                            <td>group</td>
                            <td>client, server, infinite</td>
                            <td>tree; detail on a server</td>
                            <td>Row groups with aggregates and footers</td>
                        </tr>
                        <tr>
                            <td><i>treePlugin(options)</i></td>
                            <td>no</td>
                            <td>group</td>
                            <td>client, server, infinite</td>
                            <td>group, pivot; detail on a server</td>
                            <td>Tree data from a parent key or a children field</td>
                        </tr>
                        <tr>
                            <td><i>pivotPlugin(options)</i></td>
                            <td>no</td>
                            <td>group</td>
                            <td>client, server, infinite</td>
                            <td>tree; detail on a server</td>
                            <td>Pivot mode: row and column fields, values, totals; see <a [routerLink]="'/datagrid/pivot'" fragment="overview" class="doc-link">Pivot</a></td>
                        </tr>
                        <tr>
                            <td><i>detailPlugin()</i></td>
                            <td>no</td>
                            <td>after</td>
                            <td>client, server, infinite</td>
                            <td></td>
                            <td>Master and detail rows</td>
                        </tr>
                        <tr>
                            <td><i>frozenPlugin()</i></td>
                            <td>no</td>
                            <td>after</td>
                            <td>client</td>
                            <td></td>
                            <td>Rows frozen above the others</td>
                        </tr>
                        <tr>
                            <td><i>paginationPlugin(options)</i></td>
                            <td>no</td>
                            <td>paginate</td>
                            <td>client, server, infinite</td>
                            <td></td>
                            <td>Pages cut from the view</td>
                        </tr>
                        <tr>
                            <td><i>serverPlugin()</i></td>
                            <td>no</td>
                            <td>none</td>
                            <td>client, server, infinite</td>
                            <td></td>
                            <td><i>dataMode="server"</i> and <i>"infinite"</i>, the block cache</td>
                        </tr>
                        <tr>
                            <td><i>liveDataPlugin()</i></td>
                            <td>no</td>
                            <td>none</td>
                            <td>client</td>
                            <td></td>
                            <td><i>applyTransaction</i>, live sort modes, scroll anchoring</td>
                        </tr>
                        <tr>
                            <td><i>flashPlugin(options)</i></td>
                            <td>no</td>
                            <td>none</td>
                            <td>client</td>
                            <td></td>
                            <td>The changed cells of a transaction, for a flash</td>
                        </tr>
                        <tr>
                            <td><i>exportPlugin()</i></td>
                            <td>no</td>
                            <td>none</td>
                            <td>client, server, infinite</td>
                            <td></td>
                            <td>CSV and Excel export</td>
                        </tr>
                        <tr>
                            <td><i>searchPlugin()</i></td>
                            <td>no</td>
                            <td>none</td>
                            <td>client</td>
                            <td></td>
                            <td>Find and replace over the text the cells show, with the matches highlighted; see <a [routerLink]="'/datagrid/filtering'" fragment="overview" class="doc-link">Filtering</a></td>
                        </tr>
                        <tr>
                            <td><i>fillHandlePlugin()</i></td>
                            <td>no</td>
                            <td>none</td>
                            <td>client, server, infinite</td>
                            <td></td>
                            <td>The fill handle of <i>fillHandle</i> and the Ctrl or Cmd with D and R fills; see <a [routerLink]="'/datagrid/clipboard'" fragment="copy" class="doc-link">Clipboard</a></td>
                        </tr>
                        <tr>
                            <td><i>columnResizePlugin()</i></td>
                            <td>no</td>
                            <td>none</td>
                            <td>client, server, infinite</td>
                            <td></td>
                            <td>The drag, the double click and the keys of <i>p-data-grid-column-resizer</i> for <i>resizableColumns</i>; see <a [routerLink]="'/datagrid/columns'" fragment="resize" class="doc-link">Column resize</a></td>
                        </tr>
                        <tr>
                            <td><i>columnReorderPlugin()</i></td>
                            <td>no</td>
                            <td>none</td>
                            <td>client, server, infinite</td>
                            <td></td>
                            <td>The header drag and the keyboard move of <i>reorderableColumns</i>; see <a [routerLink]="'/datagrid/columns'" fragment="overview" class="doc-link">Columns</a></td>
                        </tr>
                        <tr>
                            <td><i>rowDropPlugin()</i></td>
                            <td>no</td>
                            <td>none</td>
                            <td>client, server, infinite</td>
                            <td></td>
                            <td>Drops of rows and text on a grid with <i>acceptDrop</i>; see <a [routerLink]="'/datagrid/row-reorder'" fragment="overview" class="doc-link">Row reorder</a></td>
                        </tr>
                        <tr>
                            <td><i>revealTruncatedPlugin()</i></td>
                            <td>no</td>
                            <td>none</td>
                            <td>client, server, infinite</td>
                            <td></td>
                            <td>The whole text of a truncated cell for <i>revealTruncated</i>; see <a [routerLink]="'/datagrid/columns'" fragment="overview" class="doc-link">Columns</a></td>
                        </tr>
                        <tr>
                            <td><i>tooltipPlugin()</i></td>
                            <td>no</td>
                            <td>none</td>
                            <td>client, server, infinite</td>
                            <td></td>
                            <td>
                                The <i>description</i> of a column as the tooltip and accessible description of its header, and the <i>tooltip</i> of a column on its cells; see
                                <a [routerLink]="'/datagrid/columns'" fragment="header" class="doc-link">Header options</a>
                            </td>
                        </tr>
                        <tr>
                            <td><i>rowCommandsPlugin()</i></td>
                            <td>no</td>
                            <td>none</td>
                            <td>client, server, infinite</td>
                            <td></td>
                            <td>
                                <i>insertRow</i>, <i>duplicateRows</i>, <i>removeRows</i> and <i>newRow</i>: add, copy and remove rows from code; see <a [routerLink]="'/datagrid/editing'" fragment="add-remove" class="doc-link">Add and remove rows</a>
                            </td>
                        </tr>
                        <tr>
                            <td><i>statePlugin()</i></td>
                            <td>no</td>
                            <td>none</td>
                            <td>client, server, infinite</td>
                            <td></td>
                            <td>
                                <i>stateKey</i>, <i>stateStorage</i>, <i>stateRestore</i>, <i>stateChange</i>, <i>applyState()</i> and <i>clearState()</i>: the state kept across visits and reported; see
                                <a [routerLink]="'/datagrid/more'" fragment="state-persistence" class="doc-link">State persistence</a>
                            </td>
                        </tr>
                        <tr>
                            <td><i>columnVisibilityPlugin()</i></td>
                            <td>no</td>
                            <td>none</td>
                            <td>client, server, infinite</td>
                            <td></td>
                            <td>
                                <i>hideBelow</i> and <i>groupShow</i>: columns that hide below a grid width and in a collapsed column group; see <a [routerLink]="'/datagrid/columns'" fragment="sizing" class="doc-link">Sizing</a> and
                                <a [routerLink]="'/datagrid/columns'" fragment="tree" class="doc-link">Column tree</a>
                            </td>
                        </tr>
                        <tr>
                            <td><i>dataGridWorker(settings)</i></td>
                            <td>no</td>
                            <td>none</td>
                            <td>client, server, infinite</td>
                            <td></td>
                            <td>Sort, filter and group in a worker from 200,000 rows</td>
                        </tr>
                        <tr>
                            <td><i>rowProxyPlugin(options)</i></td>
                            <td>added by the root</td>
                            <td>none</td>
                            <td>client, server, infinite</td>
                            <td></td>
                            <td>Pooled row objects for a columnar source</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                Parts bring the gestures they need: <i>p-data-grid-row-reorder</i> brings the row drag, and The group panel the header drag. <i>fillHandlePlugin()</i>, <i>searchPlugin()</i>, <i>columnResizePlugin()</i>, <i>columnReorderPlugin()</i>,
                <i>rowDropPlugin()</i>, <i>revealTruncatedPlugin()</i> and <i>tooltipPlugin()</i> bring theirs the same way. A bundle that does not list one carries none of it.
            </p>
            <p>
                Plugins bring the rows they add: <i>groupPlugin()</i> and <i>pivotPlugin()</i> carry the group header row the body renders without a <i>pDataGridGroupRowDef</i>, and <i>detailPlugin()</i> and <i>treePlugin()</i> carry the detail panel
                and the placeholder under a node whose children are loading. Import them from <i>&#64;primeui/angular-datagrid</i>: the same names from <i>&#64;primeui/datagrid-core</i> are the plugins alone, and a grid given one of those renders no
                such row and says so once with <i>console.error</i>.
            </p>
            <p>
                <i>group</i> and <i>tree</i> build the same kind of structure and cannot be used together. <i>frozen</i> needs client data; beside <i>group</i>, <i>tree</i> or <i>detail</i> it shows the frozen rows above the view and leaves them in
                it. The registry checks all of this when the grid is created.
            </p>
            <h3 id="plugins-options">Options</h3>
            <p>Some options are also set by an input of the root, and the input wins, because the root writes it to the plugin when the grid starts. The table says where to set them.</p>
            <h4>editingPlugin</h4>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Option</th>
                            <th>Default</th>
                            <th>Set by</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>mode</i></td>
                            <td>none</td>
                            <td>The <i>editMode</i> input of the root: <i>cell</i> or <i>row</i>. With no mode nothing edits.</td>
                        </tr>
                        <tr>
                            <td><i>validate</i></td>
                            <td>none</td>
                            <td>The <i>validate</i> input: <i>(value, row, field) =&gt; message or null</i>. <i>row</i> is undefined for a columnar source.</td>
                        </tr>
                        <tr>
                            <td><i>resortOnEdit</i></td>
                            <td><i>true</i></td>
                            <td>The <i>resortOnEdit</i> input. Off, an edited row stays where it is until the sort changes.</td>
                        </tr>
                        <tr>
                            <td><i>editOnDataChange</i></td>
                            <td><i>keep</i></td>
                            <td>The <i>editOnDataChange</i> input: what an open edit does when new data replaces its row: <i>keep</i>, <i>commit</i> or <i>cancel</i>. An edit still ends when the new data no longer has its row.</td>
                        </tr>
                        <tr>
                            <td><i>messages</i></td>
                            <td>English</td>
                            <td>The <i>localeText</i> input (<i>invalidNumber</i>, <i>invalidDate</i>, <i>invalidBoolean</i>, <i>invalidValue</i>, <i>outOfRange</i>).</td>
                        </tr>
                        <tr>
                            <td><i>cellEditable</i></td>
                            <td>none</td>
                            <td>The <i>cellEditable</i> input: <i>(row, field) =&gt; boolean</i>; false keeps that cell read only for typing, the editor, paste, fill and replace. A key with no row behind it is read only.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h4>historyPlugin</h4>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Option</th>
                            <th>Default</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>historyLimit</i></td>
                            <td>100</td>
                            <td>Transactions kept. The oldest goes first.</td>
                        </tr>
                        <tr>
                            <td><i>cellLimit</i></td>
                            <td>1,000,000</td>
                            <td>Cells kept across all transactions, so one large paste cannot hold the memory of a hundred small edits. The newest transaction stays.</td>
                        </tr>
                        <tr>
                            <td><i>conflicts</i></td>
                            <td><i>'skip'</i></td>
                            <td>What undo and redo do with a cell that changed after the step. <i>'skip'</i> leaves that cell and undoes the rest of the step; <i>'overwrite'</i> writes the old value over the newer one.</td>
                        </tr>
                        <tr>
                            <td><i>onConflict</i></td>
                            <td>none</td>
                            <td>Called with the changes undo or redo left alone and the direction, <i>'undo'</i> or <i>'redo'</i>.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                To listen after the grid is created, call <i>engine.use('history')?.onConflict(listener)</i>; it returns an unsubscribe function. Without <i>historyPlugin()</i> or <i>rowCommandsPlugin()</i>, a call to their methods logs a console
                message naming the missing plugin.
            </p>
            <h4>commandsPlugin</h4>
            <p>
                Every feature as a named command, for a custom toolbar, a command palette, a keyboard map, a test or a model that drives the grid. <a [routerLink]="'/datagrid/toolbar'" fragment="commands" class="doc-link">Commands</a> covers it with
                a demo. A command calls the method of its plugin, so <i>sort.toggle</i> with <i>&#123; field: 'price' &#125;</i> does what a press on the Price header does.
            </p>
        </app-docsectiontext>
        <app-code [code]="code3" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p><i>list()</i> returns the commands this grid can run, each as <i>&#123; id, plugin, description, args &#125;</i>. A page can draw a palette from it, and a model can take it as its tools.</p>
            <p>
                The ids cover <i>sort</i>, <i>filter</i>, <i>selection</i>, <i>pagination</i>, <i>group</i>, <i>tree</i>, <i>detail</i>, <i>columns</i>, <i>editing</i>, <i>changes</i>, <i>frozen</i>, <i>search</i> and <i>export</i>, plus the commands
                a custom plugin registers; see State, commands and keys.
            </p>
            <p>
                <i>can(id)</i> says whether a command is available, and <i>run(id, args)</i> returns <i>undefined</i> for a command that did not run. A command checks its arguments against the list before it runs. A missing name, a name the command
                does not have or a value of another type stops it and leaves the grid as it was, which matters when the arguments come from a model.
            </p>
            <p>A template that reads <i>use('commands')</i> above the grid runs before the grid has its plugins, so read it with <i>?.</i> there; the value arrives with the grid.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Option</th>
                            <th>Default</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>before</i></td>
                            <td>none</td>
                            <td>
                                Called with the id and the arguments before every command, the grid's own and those of other plugins, whether it runs from <i>run</i>, a key, a menu item or <i>executeCommand</i>. Returning <i>false</i> stops the
                                command. When a command throws, the error reaches the caller and <i>after</i> is not called.
                            </td>
                        </tr>
                        <tr>
                            <td><i>after</i></td>
                            <td>none</td>
                            <td>Called with the id, the arguments and what the command returned, after it ran. A command of another plugin run by a key or a menu item has the arguments its context carries, or none.</td>
                        </tr>
                        <tr>
                            <td><i>refused</i></td>
                            <td>none</td>
                            <td>
                                Called with the id, the arguments and the reason when the arguments did not fit. Without it the reason is reported once for a command. Arguments are checked for <i>run</i> and the catalog, not for a key or a menu item.
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
        <div class="card">
            <data-grid-commands-demo />
        </div>
        <app-code [code]="demo0" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>A plugin that registers a command of the same id with <i>registerCommand</i> replaces the one of this plugin, and a plugin that wraps a method, as in A plugin on top of another, is called by the command as by every other caller.</p>
            <h4>filterPlugin</h4>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Option</th>
                            <th>Default</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>functions</i></td>
                            <td>none</td>
                            <td>
                                Row tests by match mode name: <i>custom</i>, and any custom name. A rule <i>&#123; value, matchMode: 'startsWithVowel' &#125;</i> calls <i>fn(value, filter, locale)</i> once per row on the main thread, and the result
                                is made again after any write.
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h4>groupPlugin</h4>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Option</th>
                            <th>Default</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>by</i></td>
                            <td>none</td>
                            <td>Fields to group by, outermost first, for a grid made with <i>createDataGrid</i>. With the root, set <i>groupRowsBy</i> instead.</td>
                        </tr>
                        <tr>
                            <td><i>aggregations</i></td>
                            <td>none</td>
                            <td>An aggregation per field: <i>sum</i>, <i>avg</i>, <i>min</i>, <i>max</i>, <i>count</i>, <i>first</i>, <i>last</i> or a function. A column's own <i>aggregate</i> serves the others.</td>
                        </tr>
                        <tr>
                            <td><i>defaultExpandedDepth</i></td>
                            <td>0</td>
                            <td>Groups above this level start open. <i>-1</i> opens every level.</td>
                        </tr>
                        <tr>
                            <td><i>footers</i></td>
                            <td><i>false</i></td>
                            <td>Every open group ends with a footer row. A <i>pDataGridGroupFooterDef</i> template turns it on as well.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h4>treePlugin</h4>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Option</th>
                            <th>Default</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>parentKey</i></td>
                            <td>none</td>
                            <td>The field with the key of the parent row. A row with no parent, or with a key no row has, is a root.</td>
                        </tr>
                        <tr>
                            <td><i>childrenKey</i></td>
                            <td>none</td>
                            <td>The field with the child rows. The grid flattens them into rows when the data is set.</td>
                        </tr>
                        <tr>
                            <td><i>hasChildrenKey</i></td>
                            <td>none</td>
                            <td>A field that is truthy on a row whose children are not loaded: opening it asks for them.</td>
                        </tr>
                        <tr>
                            <td><i>loadChildren</i></td>
                            <td>none</td>
                            <td>Called with the key of a node opened for the first time. The root's <i>loadChildren</i> input is the same option.</td>
                        </tr>
                        <tr>
                            <td><i>defaultExpandedDepth</i></td>
                            <td>0</td>
                            <td>Nodes above this depth start open. <i>-1</i> opens every level.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h4>paginationPlugin</h4>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Option</th>
                            <th>Default</th>
                            <th>Set by</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>paginator</i></td>
                            <td><i>false</i></td>
                            <td>The <i>paginator</i> input of the root</td>
                        </tr>
                        <tr>
                            <td><i>page</i></td>
                            <td>0</td>
                            <td>The <i>[(page)]</i> model, counted from 0</td>
                        </tr>
                        <tr>
                            <td><i>rows</i></td>
                            <td>10</td>
                            <td>The <i>[(rows)]</i> model</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h4>flashPlugin</h4>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Option</th>
                            <th>Default</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>direction</i></td>
                            <td><i>true</i></td>
                            <td>Tint a flash by the direction a number went. Off, every flash has the same color.</td>
                        </tr>
                        <tr>
                            <td><i>pending</i></td>
                            <td>5,000</td>
                            <td>Changed cells kept between two frames. A transaction that changes more drops the rest.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>At most 500 cells flash in a frame whatever these are set to.</p>
            <h4>rowProxyPlugin</h4>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Option</th>
                            <th>Default</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>capacity</i></td>
                            <td>256</td>
                            <td>Row proxies kept at first. The root sizes the pool to the rows it renders.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h4>dataGridWorker</h4>
            <p><i>dataGridWorker(settings)</i> builds the options of the worker plugin and wires the worker, the clock and the warnings.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Setting</th>
                            <th>Default</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>workerThreshold</i></td>
                            <td>200,000</td>
                            <td>Rows from which sorting and filtering leave the main thread.</td>
                        </tr>
                        <tr>
                            <td><i>worker</i></td>
                            <td><i>true</i></td>
                            <td><i>false</i> keeps all work on the main thread, in slices.</td>
                        </tr>
                        <tr>
                            <td><i>workerUrl</i></td>
                            <td>blob</td>
                            <td>A worker file the application hosts, for a content security policy without <i>worker-src blob:</i>.</td>
                        </tr>
                        <tr>
                            <td><i>sliceMs</i></td>
                            <td>5</td>
                            <td>Main thread time between two gives of the thread, in milliseconds.</td>
                        </tr>
                        <tr>
                            <td><i>retainMs</i></td>
                            <td>10,000</td>
                            <td>How long the worker keeps the arrays it was sent after its last job.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The plugin itself has five more options, <i>createWorker</i>, <i>now</i>, <i>yieldNow</i>, <i>onFallback</i> and <i>onError</i>. <i>dataGridWorker</i> fills them with the worker, <i>performance.now</i>, a scheduler yield and two
                console messages, and the grid works on the main thread when the worker cannot start. <i>workerPlugin(options)</i> of <i>&#64;primeui/datagrid-core</i> takes them directly, to run the work on a custom transport, for example in a test.
            </p>
            <ol>
                <li>Edit an owner or a revenue, then press Undo and Redo.</li>
                <li>Tick the vowel filter to see the custom match mode.</li>
                <li>Change ten revenues to watch the flash mark the cells that moved.</li>
            </ol>
            <p>
                The demo lists its plugins one by one. A custom filter function, taken from a service of the component, finds accounts that start with a vowel; history keeps 20 changes, which the <i>(cellEdit)</i> handler applies and logs; groups end
                in footers, and flashes are not tinted by direction.
            </p>
            <h3 id="plugins-custom-plugin">Custom plugin</h3>
            <p><i>defineDataGridPlugin(name, install, definition)</i> makes a plugin on the same contract as the built-in ones. The demo plugin keeps the rows with the highest price, after the sort and the filters.</p>
            <p>
                It holds its state in its own slice, binds three keys, and is saved with the grid state, so it is on again after a reload. The page reads it with <i>dataGridSliceSignal(grid, slice, read)</i>, which returns a signal of what the slice
                holds.
            </p>
            <h4>The stage</h4>
            <p>
                A plugin that changes the rows writes a stage with <i>defineStage(place, run)</i>. The places are <i>source</i>, <i>filter</i>, <i>sort</i>, <i>group</i>, <i>paginate</i>, <i>viewport</i> and <i>after</i>. A stage receives the index
                before it and returns a new <i>RowIndex</i>, or the same one when nothing changed.
            </p>
            <p>The grid reuses an index's <i>order</i> array once the rows change. Code that keeps an order between runs keeps a copy and compares <i>version</i>.</p>
        </app-docsectiontext>
        <app-code [code]="code4" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <ul>
                <li>
                    A stage is pure: it reads its input, <i>source</i>, the plugin's state and its own <i>cache</i>, and touches no DOM, timer or global. The grid runs it whenever the rows, the sort, the filters or a state it reads may have changed.
                </li>
                <li>It returns <i>input</i> when it has nothing to do, so the stages after it keep their caches.</li>
                <li>
                    A stage that throws, or returns something that is not a row index, is left out of that run. A <i>filter</i> stage that fails leaves no rows in the view, because rows that were not filtered must not look filtered; a stage in any
                    other place is skipped and the view keeps the rows the stages before it made. Either way the grid reports one error that names the plugin, through <i>reportError</i> where the platform has it and <i>console.error</i> otherwise.
                    The failure is also listed by <i>getStageErrors()</i> and announced with <i>stage-error-change</i>, one entry for each stage that failed, and it ends when that stage runs well again. The stage runs again on the next change, with
                    an empty <i>cache</i>.
                </li>
            </ul>
            <h4>State, commands and keys</h4>
            <p>
                <i>install</i> runs once per grid, when the grid is created, and returns the plugin's API. Keep everything the plugin remembers inside <i>install</i>: one plugin object can be in the list of any number of grids, and a variable outside
                <i>install</i> would be shared by all of them. <i>grid.use('name')</i> hands it out, typed by the name's entry in <i>DataGridPluginMap</i>, and <i>grid.use(plugin)</i> with the plugin object types it by the plugin. The context it
                receives:
            </p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Member</th>
                            <th>What it does</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>touch(slice)</i></td>
                            <td>Tells the listeners of the slice that something changed without running the pipeline, for state that only the page shows.</td>
                        </tr>
                        <tr>
                            <td><i>registerCommand(id, command, meta)</i></td>
                            <td>
                                Registers a command named <i>&lt;plugin&gt;.&lt;name&gt;</i>. <i>executeCommand(id)</i> on the root runs it, and so does a key of the plugin's <i>keymap</i>. A command that returns <i>false</i> did nothing. With
                                <i>meta</i>, <i>&#123; description, args &#125;</i>, the command is also listed by the <i>commands</i> plugin, so a palette or a model finds it, and <i>commands.run(id, args)</i> checks the arguments against
                                <i>args</i> and returns what the command returned.
                            </td>
                        </tr>
                        <tr>
                            <td><i>invalidateField(...fields)</i></td>
                            <td>
                                Tells the grid the values of fields changed without a write to the data, so sort, filter, search and aggregates read them again. Call it after the state a <i>valueGetter</i> reads changes, for example in a plugin that
                                derives a column from its own state.
                            </td>
                        </tr>
                        <tr>
                            <td><i>persistState(&#123; save, restore &#125;)</i></td>
                            <td>
                                Keeps the plugin's state in the <i>plugins</i> section of <i>getState()</i> and <i>applyState()</i>, and of <i>stateKey</i> when <i>stateSections</i> lists <i>plugins</i>. <i>save</i> returns JSON data;
                                <i>restore</i> checks what it is given, as it may come from storage.
                            </td>
                        </tr>
                        <tr>
                            <td><i>stateChanged()</i></td>
                            <td>Tells the grid that the saved state changed, so <i>stateChange</i> reports it once the change settles.</td>
                        </tr>
                        <tr>
                            <td><i>configureEditing(&#123; resortOnEdit &#125;)</i></td>
                            <td>For a plugin that writes cells with <i>grid.emitCellChanges(writes, 'edit')</i>: whether a sorted grid sorts an edited row again at once, <i>true</i> by default. <i>editingPlugin</i> sets it from its own option.</td>
                        </tr>
                        <tr>
                            <td><i>engine</i>, <i>grid</i></td>
                            <td>The grid: <i>subscribe(slice, listener)</i>, <i>use</i>, <i>onCellChange</i> and the rest of its API.</td>
                        </tr>
                        <tr>
                            <td><i>onUnmounted(fn)</i></td>
                            <td>Runs when the grid is destroyed.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>If a plugin's <i>install</i> throws, the grid runs without it. The exception is a plugin that took a core slice with no working plugin of that name left: then the grid is not created, and the error names the plugin and the slice.</p>
            <p>
                Every failure goes to the console and is kept. <i>getPluginErrors()</i> returns <i>&#123; plugin, message &#125;</i> for each failed plugin, and the <i>plugin-error-change</i> event carries the same list. <i>getStageErrors()</i> and
                <i>stage-error-change</i> do the same for a failed row step.
            </p>
            <p>
                To hear each failure as it happens, bind <i>(pluginError)</i> on <i>p-data-grid-root</i>. It fires with <i>&#123; plugin, stage?, error &#125;</i> for a plugin left out at install, a hook or command that throws, and a row step that
                throws; <i>stage</i> names the step, such as <i>filter</i>.
            </p>
            <p>A plugin is also left out, while the grid is still created, in these cases:</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Case</th>
                            <th>Why</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>It writes a slice that an earlier plugin writes</td>
                            <td>Two writers would fight over one slice</td>
                        </tr>
                        <tr>
                            <td>It declares a command that <i>install</i> does not register</td>
                            <td>The declaration would point at nothing</td>
                        </tr>
                        <tr>
                            <td><i>install</i> returns a promise</td>
                            <td>Install runs synchronously, so register everything before it returns</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                A key clash is milder. The first plugin keeps the key, and only the later binding is refused; that plugin stays installed. The refusal is reported once as <i>DataGrid error 65</i>, in <i>getPluginErrors()</i> and <i>(pluginError)</i>,
                and the command stays reachable through <i>executeCommand</i>.
            </p>
            <p>A <i>save</i> that throws leaves that plugin out of the saved state and is reported once. The other plugins are saved as usual.</p>
            <p>
                <i>contributes.keymap</i> binds keys by context: <i>body</i>, <i>header</i>, or <i>grid</i> for both. A key is written as <i>KeyboardEvent.key</i> names it, after its modifiers <i>Mod</i> (Cmd on a Mac, Ctrl elsewhere), <i>Ctrl</i>,
                <i>Meta</i>, <i>Alt</i> and <i>Shift</i>, such as <i>Mod+Shift+K</i>.
            </p>
            <p>A letter or digit matches the character typed, so <i>Mod+Z</i> follows AZERTY and QWERTZ layouts. When the character is not a Latin letter or digit, as on a Cyrillic layout, the physical key decides.</p>
            <p>A plugin key runs only when the grid did not use the key and no cell editor has focus, so the arrows, Enter and Escape stay with the grid. Its command receives the key event and the active cell.</p>
            <p>
                These count as a clash: one key twice in one context, a key in <i>grid</i> and in <i>body</i> or <i>header</i>, and <i>Mod+K</i> beside <i>Ctrl+K</i> or <i>Meta+K</i>. A key that does not parse, or an unknown context, is refused the
                same way.
            </p>
            <h4>State and stages, the short way</h4>
            <p>
                <i>defineState(&#123; count: 0 &#125;)</i> spares the slice bookkeeping. Reading <i>state.count</i> reads the slice <i>&lt;plugin&gt;.count</i>; assigning it writes the slice, tells the listeners and runs the stages again. Assign a
                new value, because a change inside a value goes unseen.
            </p>
            <p>For state the stages do not read, pass <i>&#123; affectsRows: false &#125;</i>. Every key belongs to the plugin, so <i>loading</i> is <i>&lt;plugin&gt;.loading</i> and never meets the grid's.</p>
            <p>
                A plugin that takes the place of a built-in one passes <i>&#123; core: true &#125;</i>, and its keys named after a core slice (<i>sort</i>, <i>filters</i>, <i>selection</i>, <i>editing</i>, <i>history</i>, <i>changes</i>,
                <i>group</i>, <i>detail</i>, <i>pagination</i>, <i>frozen</i>, <i>pivot</i>, <i>loading</i>) are that slice. Beside the built-in plugin it is a second writer, so it is left out and reported.
            </p>
            <p>
                <i>defineStage(place, run)</i> puts a row step in one of the places above; a plugin may put one in several. <i>derives(test)</i> names the fields the plugin makes in its own stage, so sort and filter leave them to it.
                <i>prepareData(run)</i> reshapes object rows when the data is set, and <i>columnar(run)</i> receives every columnar source the grid is given. <i>options</i> is the second member of the <i>[plugin, options]</i> pair the plugin is
                listed with, and <i>undefined</i> when it is listed alone. <i>patchOrder(index)</i> makes <i>index</i> the current row index without running the pipeline again, for a plugin whose own state changes the order of the rows, such as
                expanding a tree node; most plugins use <i>defineStage</i> and never need it.
            </p>
            <p><i>cache</i> is a scratch object of the plugin, shared with its stages and its API, and emptied when the data is replaced. No other plugin can reach it; put what others should see in the plugin's API.</p>
            <p>
                <i>grid.getSource()</i> gives read access to the rows by slot: <i>rowCount</i>, <i>getValue(slot, field)</i>, <i>getItem(slot)</i> and <i>getKey(slot)</i>. A slot is where the grid keeps a row, not where the row is shown;
                <i>grid.getRowIndex().order[viewIndex]</i> is the slot of the row at a place on screen. The source is replaced along with the data, so read it where it is used.
            </p>
            <p>
                <i>self</i> is the plugin's own API as the grid sees it. The plugins of the grid call their own members through it, which is what lets a plugin that replaces a member catch the inner calls too. It is complete once <i>install</i> has
                returned, so read it inside a method rather than while installing; reading it earlier throws.
            </p>
            <h4>A plugin on top of another</h4>
            <p>
                Two plugins of one name are a chain: the later one is installed first and gets the earlier one as <i>previous</i>. A plugin that does not read <i>previous</i> replaces the one below, state and stage included, and must return the whole
                API of the name, such as every method of <i>DataGridSortApi</i>.
            </p>
            <p>Whatever the last plugin returns is the API of the name. <i>grid.use('sort')</i> hands it out, typed by <i>DataGridPluginMap</i>.</p>
            <p>
                When the install of a plugin in the chain throws, the grid reports it once and goes on without it. The plugins above it stay on top of the one below, and whatever the failed install registered is taken back. When the plugin at the
                bottom throws, the name is dropped; if it owned a core slice such as <i>filters</i> and no working plugin is left, the grid is not created.
            </p>
        </app-docsectiontext>
        <app-code [code]="code5" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                To see or refuse every change of the sort, wrap <i>setSort</i>. A header click, <i>toggle</i>, the <i>sort.set</i> command, restored state and <i>setSort</i> all end there. <i>setFilters</i> and <i>setSelection</i> do the same for
                filters and selection.
            </p>
            <p>
                <i>setFilters</i> and <i>setSelection</i> with an equal value do nothing, so no wrapper runs. A <i>setSort</i> wrapper runs for an equal sort too. When rows leave the data, their keys leave the selection without a call to
                <i>setSelection</i>.
            </p>
            <p>A wrapper may call <i>previous.setFilters</i> later, after its own work. The global text and the query set with the call travel with the value object it received, so a wrapper that passes a copy later loses them.</p>
            <p>A custom plugin adds its entry to the map with declaration merging. From then on <i>grid.use('ai')</i> is typed:</p>
        </app-docsectiontext>
        <app-code [code]="code6" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>A plugin whose install throws is logged with the reason and left out; the grid works without it, except when the plugin took a core slice and nothing of its name is left to apply it. Then the grid is not created.</p>
            <p>
                A plugin that replaces <i>sort</i> also replaces the live sort hold and the worker path, which come from <i>sortPlugin</i>. Its comparator must be a total order: opposite signs for swapped arguments, 0 for equal keys, never
                <i>NaN</i>. The built-in sort is stable, keeping equal rows in data order.
            </p>
            <p>
                What a plugin can change ends at the parts. A part such as <i>p-data-grid-pagination</i> gets its behavior from the built-in plugin of its name, through a channel only the built-in factories fill. This holds for <i>filter</i>,
                <i>selection</i>, <i>pagination</i>, <i>group</i>, <i>tree</i>, <i>pivot</i>, <i>frozen</i>, <i>flash</i> and the editing plugins, so a replacement for one of them keeps the built-in below it and calls <i>previous</i>.
            </p>
            <p>An outside plugin cannot add a part, a root input or a root method. Reach its API with <i>grid.use(name)</i>, build its controls as custom components, and enter the grid UI through the commands and menu items it registers.</p>
            <h4>The declaration</h4>
            <ul>
                <li>
                    Plugins are installed in the order of the list, and a plugin is installed after the plugins it names in <i>requires</i>, wherever they stand in the list. Stages of one place that share an <i>order</i>, and the
                    <i>prepareData</i> and <i>columnar</i> hooks, run in that same order. <i>requires</i> and <i>conflicts</i> are checked when the grid is created, and <i>interactsWith</i> names the plugins this one works together with;
                    <i>modes</i> lists the data modes it works in, and a plugin that says nothing works in every mode unless it defines a stage, and then it is client only, so a plugin that only adds interface, such as <i>csvTools</i> below, runs in
                    a server or infinite grid too. Plugins that require each other in a circle are refused, and the error lists the cycle, for example <i>a -&gt; b -&gt; a</i>.
                </li>
                <li>
                    <i>contributes.commands</i> lists the commands <i>install</i> registers, and a plugin whose <i>install</i> does not register a listed command is left out when the grid is created, so no declared key is held for a command that
                    never runs. <i>contributes.keymap</i> lists the keys; <i>dataTypes</i>, <i>filterMatchModes</i>, <i>aggregations</i>, <i>stateKeys</i> and <i>parts</i> are names for tools and the docs, which the grid does not act on.
                </li>
                <li>
                    The name is one word without dots or spaces, because it names the plugin's state and commands. Two plugins that share a name by accident form a chain, so a page's own plugin takes a name no other plugin uses, such as
                    <i>acmeTopRows</i>.
                </li>
                <li><i>pluginEntry(plugin, options)</i> makes the <i>[plugin, options]</i> pair for the list, with the options checked against the options type of that plugin.</li>
                <li><i>datagrid.pluginApi</i>, <i>[min, max]</i>, is the range of plugin API versions the declaration works with; <i>pluginApiVersion</i> is the version it was built for.</li>
                <li>
                    <i>pluginApiVersion</i> is 0 while the grid is in beta, so the contract can still change. A plugin built for another version says which versions it works with in the declaration, <i>pluginApi: [0, 1]</i>, lowest and highest. When
                    the grid is created, it refuses a plugin whose range leaves out the grid's version, with a message that names the plugin and both versions. Without <i>pluginApi</i> only the version the plugin was built for is accepted.
                </li>
            </ul>
            <h3 id="plugins-adding-items-to-the-grids-menus-and-toolbar">Adding items to the grid's menus and toolbar</h3>
            <p>
                A plugin can put an item into the grid's own interface: the menu of a column, the context menu and the toolbar. The application wires nothing, because the parts read the items the installed plugins contributed. A grid without the
                plugin shows nothing extra.
            </p>
            <p><i>contributions(grid, pluginName)</i> from <i>&#64;primeui/angular-datagrid</i> returns the tools for one plugin. Call it inside <i>install</i> with <i>context.grid</i>.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Member</th>
                            <th>What it does</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>add(point, item)</i></td>
                            <td>Adds an item to <i>'columnMenu'</i>, <i>'contextMenu'</i> or <i>'toolbar'</i> and returns a function that takes it back.</td>
                        </tr>
                        <tr>
                            <td><i>locale(&#123; en: &#123;...&#125; &#125;)</i></td>
                            <td>Adds texts by language tag. A key <i>copy</i> of the plugin <i>csvTools</i> is stored as <i>csvTools.copy</i>.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>An item is <i>&#123; id, command, labelKey, icon?, order?, when?, enabled? &#125;</i>.</p>
            <ul>
                <li><i>id</i> is unique among the items of the point.</li>
                <li><i>command</i> is the id of a command the plugin registered with <i>registerCommand</i>. Activating the item runs it with <i>executeCommand</i>, so a key or a script can run the same command.</li>
                <li>
                    <i>labelKey</i> is the full key, for example <i>csvTools.copy</i>. The grid looks it up in the <i>localeText</i> of the application, then in the texts of the plugin for the grid's <i>locale</i> (<i>de-AT</i> tries <i>de-AT</i>,
                    then <i>de</i>), then in the English texts, and shows the key itself when nothing has it.
                </li>
                <li><i>icon</i> is the <i>d</i> attribute of an SVG path on a 24 by 24 grid. The presets draw it in the text colour. Nothing framework specific goes into an item, so one plugin serves every framework and every preset.</li>
                <li><i>order</i> sorts the items of a point, lowest first. Items of one order keep the order they were added in.</li>
                <li>
                    <i>when(target)</i> decides whether the item shows for a target: the column's field in the column menu, <i>&#123; key, field &#125;</i> of the cell in the context menu, and nothing in the toolbar. It and <i>enabled</i> are the
                    only plugin code the parts run.
                </li>
            </ul>
            <p>A <i>when</i>, <i>enabled</i> or <i>pressed</i> that throws is reported once and counts as hidden, disabled and not pressed, so one faulty item cannot stop the grid from drawing.</p>
            <p>
                The command receives the target: <i>&#123; field &#125;</i> in the column menu, <i>&#123; key, field &#125;</i> in the context menu (also as <i>context.cell</i>), and nothing from the toolbar. Declare the arguments in the
                <i>meta</i> of <i>registerCommand</i> so the catalog lists them.
            </p>
            <p>An item whose command is gone is left out. An item for a built-in command such as <i>sort.clear</i> is disabled when its plugin is not installed.</p>
            <p>An item the plugin gives <i>enabled(target)</i> is drawn disabled while it returns <i>false</i>: <i>when</i> hides an item, <i>enabled</i> shows it but cannot be used.</p>
            <p>
                The demo below installs a plugin of the page that adds "Copy column as CSV" to every column menu and "Copy view as CSV" to the toolbar. The buttons switch the grid's <i>locale</i> between <i>en</i> and <i>de</i>, and the plugin's
                labels follow.
            </p>
        </app-docsectiontext>
        <div class="card">
            <dg-features-plugins-contributions-demo />
        </div>
        <app-code [code]="code7" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <h4>Reading the items</h4>
            <p>
                The menus hand the items to the application, which draws them. <i>pDataGridColumnMenuDef</i>, <i>pDataGridToolbarDef</i> and <i>pDataGridContextMenuDef</i> templates receive <i>contributions</i> and <i>runContribution(id, event?)</i>,
                and the directives expose <i>contributions</i> as a signal. The context menu template gets them with the cell. Each item has <i>id</i>, a localized <i>label</i>, <i>icon</i>, <i>command</i> and <i>disabled</i>.
            </p>
            <p>The preset column menu draws the items after a separator as <i>role="menuitem"</i>, and the preset toolbar as buttons named by the label; a disabled item is a disabled control.</p>
            <p>
                The context menu part draws them itself as buttons after the items of its template, also when it has none, with <i>role="menuitem"</i> (<i>menuitemcheckbox</i> with <i>aria-checked</i> for a toggle item); pressing one runs the command
                and closes the menu. To draw them by hand, set <i>contributed="none"</i> on the part and use <i>contributions</i> and <i>runContribution(id)</i> from the cell.
            </p>
            <p>Run the command with <i>runContribution</i>, not with <i>executeCommand</i>, so the target is passed the same way in every part.</p>
            <h3 id="plugins-words-these-pages-use">Words these pages use</h3>
            <p>Some features have two names in these pages, one for the part and one for what a user sees. The pairs below mean the same feature.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Term</th>
                            <th>What it is</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Detail row, detail panel</td>
                            <td>The detail row is the part, <i>p-data-grid-detail-row</i>, that the grid inserts under an expanded row. The detail panel is the content the application renders inside it.</td>
                        </tr>
                        <tr>
                            <td>Column toggle, column chooser</td>
                            <td>
                                The column toggle is the headless part, <i>p-data-grid-column-toggle</i>, that lists the columns and flips their visibility. The column chooser is the preset button and popover built on it,
                                <i>p-data-grid-column-chooser-ui</i>.
                            </td>
                        </tr>
                        <tr>
                            <td>Filter menu</td>
                            <td>The popover a column's filter button opens, <i>p-data-grid-filter-menu-ui</i> in the presets. The PrimeReact, PrimeVue and PrimeNG tables open the same kind of popover with <i>filterDisplay="menu"</i>.</td>
                        </tr>
                        <tr>
                            <td>Frozen, pinned</td>
                            <td>
                                Frozen is the name in the API: <i>frozenValue</i> and <i>p-data-grid-frozen-tbody</i>, frozen columns and the frozen plugin. Pin and Unpin are the words of the context menu items that freeze a row, because users know
                                them.
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
    `
})
export class DgReferencePluginsDoc {
    readonly code1: Code = {
        typescript: `import { Component } from '@angular/core';
import { DataGridParts, flashPlugin, liveDataPlugin } from '@primeui/angular-datagrid';

@Component({
    imports: [DataGridParts],
    template: \`<p-data-grid-root [data]="rows" dataKey="id" [plugins]="plugins" ariaLabel="Quotes" [prepareKeys]="true">...</p-data-grid-root>\`
})
export class Quotes {
    readonly plugins = [liveDataPlugin(), flashPlugin({ direction: false })];
    readonly rows: Array<{ id: number }> = [];
}`
    };
    readonly code2: Code = {
        typescript: `@Component({
    providers: [provideDataGridPlugins(() => [paginationPlugin()])]
})`
    };
    readonly code3: Code = {
        typescript: `export class Orders {
    readonly plugins = [commandsPlugin()];

    sortByPrice(grid: DataGridRoot): void {
        grid.executeCommand('sort.toggle', { field: 'price' });
        grid.executeCommand('filter.set', { field: 'status', value: 'Open' });
    }

    exportRows(grid: DataGridRoot) {
        const commands = grid.engine.use('commands');

        return { csv: commands?.run('export.csv'), available: commands?.list() ?? [] };
    }
}`
    };
    readonly code4: Code = {
        typescript: `import { defineDataGridPlugin } from '@primeui/angular-datagrid';

export const topRows = defineDataGridPlugin('topRows', ({ defineState, defineStage }) => {
    const state = defineState({ on: false, count: 10 });

    defineStage('after', ({ input, source, rowIndex }) => {
        if (!state.on || input.length <= state.count) return input;

        const rows = Array.from(input.order.subarray(0, input.length));
        const value = (row: number) => Number(source.getValue(row, 'price')) || 0;

        rows.sort((a, b) => value(b) - value(a));

        return rowIndex(Uint32Array.from(rows.slice(0, state.count)), state.count);
    });

    return {
        show: (count: number) => {
            state.count = count;
            state.on = true;
        },
        hide: () => {
            state.on = false;
        }
    };
});`
    };
    readonly code5: Code = {
        typescript: `const serverSort = defineDataGridPlugin('sort', ({ previous, defineStage, grid }) => {
    defineStage('sort', ({ input }) => input);
    grid.subscribe('sort', () => reload(grid.getSort()));

    return previous;
});

const nullsLast = defineDataGridPlugin('sort', ({ previous }) => ({
    ...previous,
    getComparator: (column) => (column.field === 'price' ? compareNullsLast : previous.getComparator(column))
}));

const guarded = defineDataGridPlugin('sort', ({ previous }) => ({
    ...previous,
    toggle(field, options) {
        if (hasUnsavedChanges()) return askToSave();

        previous.toggle(field, options);
    }
}));`
    };
    readonly code6: Code = {
        typescript: `declare module '@primeui/datagrid-types' {
    interface DataGridPluginMap {
        ai: AiApi;
    }
}`
    };
    readonly code7: Code = {
        typescript: `import { contributions, defineDataGridPlugin } from '@primeui/angular-datagrid';

const COPY = 'M16 1H4a2 2 0 0 0-2 2v14h2V3h12V1zm3 4H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm0 16H8V7h11v14z';

export const csvTools = defineDataGridPlugin('csvTools', ({ grid, registerCommand }) => {
    registerCommand('csvTools.copyColumn', ({ args }) => copyColumn(grid, String(args?.field)), { description: 'Copies one column as CSV text.', args: { field: 'string' } });

    const ui = contributions(grid, 'csvTools');

    ui.locale({ en: { copyColumn: 'Copy column as CSV' }, de: { copyColumn: 'Spalte als CSV kopieren' } });
    ui.add('columnMenu', { id: 'copyColumn', command: 'csvTools.copyColumn', labelKey: 'csvTools.copyColumn', icon: COPY });

    return {};
});`
    };
    readonly demo0: Code = {
        typescript: `import { ChangeDetectionStrategy, Component, computed, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { commandsPlugin, type DataGridCommandDescription, type DataGridSelection, DataGridUI, type DataGridUIColumn, EMPTY_SELECTION } from '@openng/optimus-ui/datagrid';
import { ButtonDirective } from '@openng/optimus-ui/button';
import { Checkbox } from '@openng/optimus-ui/checkbox';
import { InputText } from '@openng/optimus-ui/inputtext';
import { createProducts, type Product } from '../data/products';

const SAMPLES: Readonly<Record<string, Readonly<Record<string, unknown>>>> = {
    'sort.toggle': { field: 'price' },
    'sort.set': { sort: [{ field: 'category', order: 1 }] },
    'filter.set': { field: 'category', value: 'Clothing', matchMode: 'equals' },
    'filter.clearField': { field: 'category' },
    'filter.global': { value: 'blue' },
    'selection.select': { keys: [1, 2, 3] },
    'selection.only': { key: 5 },
    'pagination.page': { page: 3 },
    'pagination.rows': { rows: 50 },
    'columns.hide': { field: 'category' },
    'columns.show': { field: 'category' },
    'columns.move': { field: 'price', position: 0 },
    'columns.width': { field: 'name', width: 320 },
    'columns.freeze': { field: 'code', frozen: 'start' }
};

@Component({
    selector: 'data-grid-commands-demo',
    imports: [DataGridUI, FormsModule, ButtonDirective, Checkbox, InputText],
    standalone: true,
    template: \`
        <div class="flex flex-col gap-3">
            <div class="flex flex-wrap items-center gap-3">
                <input pInputText type="search" class="w-72 max-w-full" placeholder="Find a command" aria-label="Find a command" [ngModel]="query()" (ngModelChange)="query.set($event)" />
                <label class="flex items-center gap-2 text-sm"><p-checkbox [binary]="true" [ngModel]="locked()" (ngModelChange)="locked.set($event)" /> Refuse the sort commands</label>
                <span class="basis-full min-h-6 text-sm text-muted-color tabular-nums" role="status">{{ log() }}</span>
                <span class="inline-block min-w-32 text-sm text-muted-color tabular-nums">{{ selection().all ? 'Every row' : selection().keys.size }} selected</span>
            </div>
            <ul class="m-0 flex h-40 list-none flex-wrap content-start gap-2 overflow-auto p-0" aria-label="Commands of this grid">
                @for (command of shown(); track command.id) {
                    <li>
                        <button pButton type="button" size="small" severity="secondary" [outlined]="true" [title]="command.description" (click)="run(command)">
                            <code>{{ command.id }}</code>
                        </button>
                    </li>
                }
            </ul>
            <p-data-grid-ui #ui [data]="rows" dataKey="id" [columns]="columns" [plugins]="plugins" height="20rem" ariaLabel="Products driven by commands" [paginator]="true" [(rows)]="pageRows" selectionMode="multiple" [(selection)]="selection" />
        </div>
    \`,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class CommandsDemo {
    readonly rows: Product[] = createProducts(2_000);
    readonly columns: DataGridUIColumn<Product>[] = ['code', 'name', 'category', { field: 'price', dataType: 'number', align: 'end' }];
    readonly pageRows = signal(20);
    readonly selection = signal<DataGridSelection>(EMPTY_SELECTION);
    readonly query = signal('');
    readonly locked = signal(false);
    readonly log = signal('Press a command.');
    readonly plugins = [
        commandsPlugin({
            before: (id) => !(this.locked() && id.startsWith('sort.')),
            after: (id, args) => this.log.set(\`Ran \${id} \${Object.keys(args).length > 0 ? JSON.stringify(args) : ''}\`),
            refused: (id, _args, reason) => this.log.set(\`Did not run \${id}: \${reason}\`)
        })
    ];

    private readonly ui = viewChild.required<DataGridUI<Product>>('ui');
    private readonly commands = computed(() => this.ui().grid().engine.use('commands')?.list() ?? []);
    protected readonly shown = computed(() => {
        const query = this.query().trim().toLowerCase();

        return this.commands().filter((command) => (command.id in SAMPLES || Object.keys(command.args).length === 0) && (query === '' || command.id.toLowerCase().includes(query) || command.description.toLowerCase().includes(query)));
    });

    protected run(command: DataGridCommandDescription): void {
        const ran = this.ui().grid().executeCommand(command.id, SAMPLES[command.id]);

        if (!ran) this.log.set(\`\${command.id} did not run.\`);
    }
}`
    };
}
