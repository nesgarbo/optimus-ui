import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'dg-reference-troubleshooting-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Each row is a symptom, what to check and the fix.</p>
            <h3 id="troubleshooting-nothing-on-screen">Nothing on screen</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Symptom</th>
                            <th>Check</th>
                            <th>Fix</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>The page is very tall, or rows past about 500 are blank (<i>DataGrid error 118</i>)</td>
                            <td>The height of <i>p-data-grid-table-container</i></td>
                            <td>
                                The container is the scroll element and needs a height: a <i>style</i>, a <i>class</i>, or a flex parent that gives it one. Without one it grows with the rows, and the grid caps it at 20000 px and scrolls inside it
                            </td>
                        </tr>
                        <tr>
                            <td>The grid is unstyled text, or the page is millions of pixels tall (<i>DataGrid error 119</i>)</td>
                            <td>The two stylesheets in the global styles</td>
                            <td>Import the theme file, then <i>style.css</i>; see <a [routerLink]="'/datagrid'" fragment="setup" class="doc-link">Setup</a></td>
                        </tr>
                        <tr>
                            <td>Styles load and another rule wins</td>
                            <td>The specificity of the grid rule</td>
                            <td>Use a selector as specific as the grid's, or import the grid into a layer; see <a [routerLink]="'/datagrid'" fragment="setup" class="doc-link">Cascade layer</a></td>
                        </tr>
                        <tr>
                            <td>A license message over the grid</td>
                            <td>The license key</td>
                            <td>Register the key as <a [routerLink]="'/datagrid'" fragment="setup" class="doc-link">Setup</a> describes</td>
                        </tr>
                        <tr>
                            <td><i>p-data-grid-ui</i> is not a known element</td>
                            <td>Whether the project has the UI parts</td>
                            <td>Run the CLI command on <a [routerLink]="'/datagrid'" fragment="data-grid-ui" class="doc-link">Ready-made Grid</a> and import <i>DataGridUI</i> from the copied folder</td>
                        </tr>
                        <tr>
                            <td>A cell with an <i>&#64;if</i> inside shows the value</td>
                            <td>Whether the <i>&#64;if</i> renders nothing on the first render</td>
                            <td>Wrap the content in an element, so the cell is a cell with content from the start; see <a [routerLink]="'/datagrid'" fragment="first-grid" class="doc-link">Cells</a></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="troubleshooting-data">Data</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Symptom</th>
                            <th>Check</th>
                            <th>Fix</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>A pushed row or a changed field does not show</td>
                            <td>Whether the array and the row objects are new</td>
                            <td>Set a new array with new objects for the changed rows, or call <i>refresh()</i>; see <a [routerLink]="'/datagrid/data-binding'" fragment="updating-data" class="doc-link">Updating Data</a></td>
                        </tr>
                        <tr>
                            <td>Selection or an edit lands on another row</td>
                            <td><i>dataKey</i></td>
                            <td>Name a field that is unique for every row; the grid follows rows by this key</td>
                        </tr>
                        <tr>
                            <td>An edited value returns to the old one</td>
                            <td>A handler for <i>(cellEdit)</i></td>
                            <td>The grid does not write into the data. Apply the change in the handler; see <a [routerLink]="'/datagrid/editing'" fragment="apply" class="doc-link">Applying Changes</a></td>
                        </tr>
                        <tr>
                            <td>A date column sorts or filters wrongly</td>
                            <td>The values of the field</td>
                            <td>Give the column <i>Date</i> objects or epoch milliseconds and <i>dataType="date"</i>. Convert text dates when the data arrives, or with a <i>valueGetter</i></td>
                        </tr>
                        <tr>
                            <td>A number filter matches nothing</td>
                            <td><i>dataType</i> on the header cell</td>
                            <td>Declare <i>dataType="number"</i>. A column without a type that holds any text compares as text</td>
                        </tr>
                        <tr>
                            <td>A value kept from a row template changes later</td>
                            <td>Whether the data is a columnar source</td>
                            <td>The row object of a columnar source is reused for other rows. Keep <i>item.toObject()</i>, not <i>item</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="troubleshooting-features">Features</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Symptom</th>
                            <th>Check</th>
                            <th>Fix</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>Grouping, editing, pagination or export does nothing</td>
                            <td>The root's <i>[plugins]</i></td>
                            <td>
                                Add the plugin of the feature, for example <i>groupPlugin()</i> or <i>paginationPlugin()</i>; the console names the missing plugin once. See
                                <a [routerLink]="'/datagrid/reference'" fragment="plugins" class="doc-link">Plugins</a>
                            </td>
                        </tr>
                        <tr>
                            <td>The grid throws on creation and names two plugins (<i>DataGrid error 62</i>, <i>63</i>, <i>67</i> or <i>68</i>)</td>
                            <td>The combination</td>
                            <td>The two plugins cannot be used together, or one needs another; the message says which</td>
                        </tr>
                        <tr>
                            <td>The plugins seem to reset on every change</td>
                            <td>Where the <i>plugins</i> array lives</td>
                            <td>Keep the array in a field. An array built in the template is a new one on every change detection</td>
                        </tr>
                        <tr>
                            <td>Sorting a very large column blocks the page</td>
                            <td>The size of the data</td>
                            <td>Declare the column types, use a columnar source, and add <i>dataGridWorker()</i> from 200,000 rows; see Large Data</td>
                        </tr>
                        <tr>
                            <td>Frozen columns leave no room on a phone</td>
                            <td>The width of the frozen columns</td>
                            <td>Bind <i>[frozen]</i> to a breakpoint, so the columns scroll on a narrow screen</td>
                        </tr>
                        <tr>
                            <td>The console says a plugin failed in process (<i>DataGrid error 113</i> or <i>114</i>)</td>
                            <td>The function the message names</td>
                            <td>
                                A comparator or a custom stage threw. The grid leaves a sorting or decorating step out, so the rows may be unsorted; a failed filter step leaves no rows in the view. <i>getStageErrors()</i> names the step. A
                                <i>valueGetter</i> that throws reads as an empty value for that row
                            </td>
                        </tr>
                        <tr>
                            <td>A listener wrote to the grid on each of 100 notices (<i>DataGrid error 112</i>)</td>
                            <td>The listener that writes to the grid</td>
                            <td>A listener of <i>onChange</i>, <i>subscribe</i> or <i>onTransaction</i> that writes on every call keeps the grid changing. Write only when the state differs from the wanted one</td>
                        </tr>
                        <tr>
                            <td>Rows written after the grid is destroyed do not appear</td>
                            <td>When the write happens</td>
                            <td>A destroyed grid holds no rows and ignores <i>setData</i> and <i>applyTransaction</i>. Stop the feed or the request when the component is destroyed</td>
                        </tr>
                        <tr>
                            <td>One grid opens with the layout of another</td>
                            <td>The <i>stateKey</i> of the two grids</td>
                            <td>Two grids that share a <i>stateKey</i> overwrite each other's saved state. Give every grid a key of its own</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="troubleshooting-angular-and-the-platform">Angular and the platform</h3>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Symptom</th>
                            <th>Check</th>
                            <th>Fix</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>style="height: ..."</i> is refused by the security policy</td>
                            <td><i>style-src-attr</i> in the policy</td>
                            <td>Give the height from a class or a <i>[style.height.px]</i> binding; see <a [routerLink]="'/datagrid'" fragment="setup" class="doc-link">Setup</a></td>
                        </tr>
                        <tr>
                            <td>The worker does not start under a strict policy</td>
                            <td><i>worker-src</i></td>
                            <td>Allow <i>blob:</i>, or host the worker file and pass <i>workerUrl</i>; see Worker</td>
                        </tr>
                        <tr>
                            <td>A test finds only some of the rows</td>
                            <td>The size of the test viewport</td>
                            <td>Only the rows in view exist. See <a [routerLink]="'/datagrid'" fragment="testing" class="doc-link">Testing</a> for a test that gives the grid a height</td>
                        </tr>
                        <tr>
                            <td><i>&#64;ui/datagrid</i> cannot be resolved</td>
                            <td>The path alias in <i>tsconfig.json</i></td>
                            <td>Point the alias at the folder the CLI wrote, or import with a relative path; see <a [routerLink]="'/datagrid'" fragment="data-grid-ui" class="doc-link">Setup</a></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="troubleshooting-editing">Editing</h3>
            <ul>
                <li>A write to a field of a row that is already invalid is refused, and so is any write that adds a validation message.</li>
                <li>A validator answer that arrives after the cell changed again, or after an undo, is ignored. A refused cell keeps its value.</li>
                <li>Find and replace and <i>setCellValue</i> cannot wait for a validator: a promise there refuses the value with the <i>invalidValue</i> label.</li>
                <li>A typed integer column, such as an <i>Int32Array</i> in a columnar source, refuses a fraction or a number past its range with the <i>outOfRange</i> label.</li>
                <li>Undo compares for conflicts when an edit settles. A transaction or new data in the same task settles the edit first.</li>
                <li>With server data, a row that is not loaded is not taken for a removed one.</li>
                <li>With an input method editor, the first key (reported as <i>Process</i>) opens the cell and the composition is left to the browser.</li>
                <li>A press on a grid scrollbar keeps a cell edit open.</li>
                <li>The result of a paste counts the cells a page or zone cut off in <i>clipped</i>, next to <i>applied</i>, <i>skipped</i> and <i>rejected</i>.</li>
            </ul>
            <h3 id="troubleshooting-server-data-and-sorting">Server data and sorting</h3>
            <ul>
                <li>The row count of the last answer stays until the new one arrives.</li>
                <li>A failed block is asked for again when the view asks for a different set of blocks. <i>(requestError)</i> reports it before <i>(loadEnd)</i>.</li>
                <li>A <i>pivotColumns</i> entry without a <i>keys</i> list makes the request fail, reported by <i>(requestError)</i>.</li>
                <li>Reopening open groups or tree rows sends one request per open row in view.</li>
                <li>A select all export needs a data source and a selection without cell ranges, or it fails with <i>DataGrid error 40</i>. A row that was not asked for throws <i>DataGrid error 93</i>.</li>
                <li>While a sort job runs, the table has <i>aria-busy</i> and the root <i>data-computing</i>. A result for an older sort is dropped.</li>
            </ul>
            <h3 id="troubleshooting-messages">Messages</h3>
            <p>
                Most messages are written as a code, <i>DataGrid error N</i>, with the values of the message after a colon. The tables below are keyed by that code, so a message found in the console or a log search leads to its cause. The full text
                of each code is in Error codes.
            </p>
            <h4>Plugins</h4>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Code or message starts with</th>
                            <th>What it means</th>
                            <th>Fix</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>DataGrid error &lt;code&gt;</i></td>
                            <td>The grid writes a code in place of the message; the values the message fills in follow the colon</td>
                            <td>Look the code up in Error codes.</td>
                        </tr>
                        <tr>
                            <td><i>DataGrid error 120</i></td>
                            <td>An input, part or method of a feature was used and the plugin of that feature is not in the grid's plugins. Each missing plugin is reported once</td>
                            <td>Add the plugin the message names to <i>[plugins]</i>, as <a [routerLink]="'/datagrid/reference'" fragment="plugins" class="doc-link">Plugins</a> shows</td>
                        </tr>
                        <tr>
                            <td><i>DataGrid error 121</i></td>
                            <td>The short form of the same notice, written to the console through the grid's report channel</td>
                            <td>Add the plugin the message names to <i>plugins</i></td>
                        </tr>
                        <tr>
                            <td><i>DataGrid error 90</i></td>
                            <td><i>dataMode</i> is <i>server</i> or <i>infinite</i> and the grid has no <i>serverPlugin()</i></td>
                            <td>Add <i>serverPlugin()</i> to the plugins</td>
                        </tr>
                        <tr>
                            <td><i>DataGrid error 73</i></td>
                            <td><i>applyTransaction</i> was called without <i>liveDataPlugin()</i></td>
                            <td>Add <i>liveDataPlugin()</i> to the plugins</td>
                        </tr>
                        <tr>
                            <td><i>DataGrid error 62</i>, <i>DataGrid error 63</i>, <i>DataGrid error 67</i>, <i>DataGrid error 68</i></td>
                            <td>The plugins of the grid do not fit: one needs another that is missing, two exclude each other, or a plugin does not support the data mode. Thrown when the grid is created</td>
                            <td>Add the required plugin, remove one of the pair, or change <i>dataMode</i>. The Conflicts with column of <a [routerLink]="'/datagrid/reference'" fragment="plugins" class="doc-link">Plugins</a> lists the pairs</td>
                        </tr>
                        <tr>
                            <td><i>DataGrid error 57</i>, <i>DataGrid error 58</i>, <i>DataGrid error 115</i></td>
                            <td>The install of a plugin threw. The text after the colon is the cause, and <i>(layer &lt;n&gt;)</i> is the place in the plugin list. The grid carries on without the plugin</td>
                            <td>Fix the cause the message gives. When it reads <i>it requires "&lt;other&gt;", which failed to install</i>, fix <i>&lt;other&gt;</i> first</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h4>Writing a plugin</h4>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Code or message starts with</th>
                            <th>What it means</th>
                            <th>Fix</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>DataGrid error 59</i></td>
                            <td>A plugin object was written by hand</td>
                            <td>Make the plugin with <i>defineDataGridPlugin</i></td>
                        </tr>
                        <tr>
                            <td><i>DataGrid error 60</i></td>
                            <td>A plugin name has a dot or a space</td>
                            <td>Name it with one word</td>
                        </tr>
                        <tr>
                            <td><i>DataGrid error 61</i></td>
                            <td>The plugin targets another version of the plugin contract than the grid runs</td>
                            <td>Update the plugin or the grid so both use the same plugin API version</td>
                        </tr>
                        <tr>
                            <td><i>DataGrid error 14</i>, <i>DataGrid error 15</i>, <i>DataGrid error 45</i>, <i>DataGrid error 53</i>, <i>DataGrid error 56</i></td>
                            <td>A custom plugin uses a stage, a contribution point or a command name that does not exist, names one twice, or declares a command its install does not register</td>
                            <td>Use one of the stage and point names the message lists, and register each declared command once as <i>&lt;plugin&gt;.&lt;name&gt;</i></td>
                        </tr>
                        <tr>
                            <td><i>DataGrid error 64</i>, <i>DataGrid error 98</i>, <i>DataGrid error 99</i>, <i>DataGrid error 100</i></td>
                            <td>A key binding names a context other than grid, header or body, or its text has an empty part, no key or two keys</td>
                            <td>Write the binding with the modifiers first and one key, as in <i>Alt+Shift+K</i></td>
                        </tr>
                        <tr>
                            <td><i>DataGrid error 2</i>, <i>DataGrid error 82</i>, <i>DataGrid error 83</i></td>
                            <td>A plugin wrote a state slice that another plugin owns, or one that no plugin owns</td>
                            <td>Write only the slices the plugin declares</td>
                        </tr>
                        <tr>
                            <td><i>DataGrid error 42</i>, <i>DataGrid error 43</i></td>
                            <td>A plugin read its own API during install, or read <i>previous</i> with no plugin of the same name below it</td>
                            <td>Read <i>self</i> inside a method; use <i>previous</i> only in a plugin that wraps an earlier one</td>
                        </tr>
                        <tr>
                            <td><i>DataGrid error 47</i>, <i>DataGrid error 48</i>, <i>DataGrid error 116</i></td>
                            <td>A stage of a plugin returned something other than a row index, a row index of the wrong length, or a row out of range or twice. The grid reports it as a stage failure; <i>getStageErrors()</i> names the step</td>
                            <td>Return the input, or a row index made with <i>rowIndex()</i> that lists each row of the source at most once</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h4>Data and edits</h4>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Code or message starts with</th>
                            <th>What it means</th>
                            <th>Fix</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>DataGrid error 88</i></td>
                            <td>The data is a hand written object, not a columnar source</td>
                            <td>Make it with <i>createColumnarSource</i> or <i>readArrowIpc</i></td>
                        </tr>
                        <tr>
                            <td><i>DataGrid error 89</i></td>
                            <td><i>dataKey</i> is a function and the data is a columnar source</td>
                            <td>Use a field name for <i>dataKey</i></td>
                        </tr>
                        <tr>
                            <td><i>DataGrid error 72</i></td>
                            <td><i>applyTransaction</i> was called on a columnar source, which cannot change in place</td>
                            <td>Replace the vector of the column, for example with <i>applyColumnChanges</i></td>
                        </tr>
                        <tr>
                            <td><i>DataGrid error 76</i>, <i>DataGrid error 77</i>, <i>DataGrid error 78</i>, <i>DataGrid error 79</i>, <i>DataGrid error 80</i></td>
                            <td>The arguments of <i>createColumnarSource</i> do not agree: a vector has another length than the row count, or a code points outside its dictionary</td>
                            <td>Give every column the same length as the row count and keep each code below the size of the dictionary</td>
                        </tr>
                        <tr>
                            <td><i>DataGrid error 69</i></td>
                            <td>A row was read by a view index that the view does not have</td>
                            <td>Read rows with an index from 0 to the row count minus 1; after a sort or filter the count changes</td>
                        </tr>
                        <tr>
                            <td><i>DataGrid error 91</i></td>
                            <td>A column method was called for a field that no header cell declares</td>
                            <td>Declare the column with a header cell, or call the method after the header has rendered</td>
                        </tr>
                        <tr>
                            <td><i>DataGrid error 84</i></td>
                            <td>A selection object was changed in place</td>
                            <td>Make a new selection object and set it</td>
                        </tr>
                        <tr>
                            <td><i>DataGrid error 112</i></td>
                            <td>A change listener writes to the grid, which notifies the listener again, in a loop</td>
                            <td>Stop the listener from writing on every notice, or write only when the value differs</td>
                        </tr>
                        <tr>
                            <td><i>DataGrid error 21</i>, <i>DataGrid error 26</i>, <i>DataGrid error 8</i>, <i>DataGrid error 9</i>, <i>DataGrid error 10</i></td>
                            <td>A method got a value of the wrong kind: a ranges list, a text or number for the global filter, or a saved pivot of the wrong shape</td>
                            <td>Pass what the message names</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h4>Trees, pivot and export</h4>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Code or message starts with</th>
                            <th>What it means</th>
                            <th>Fix</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>DataGrid error 5</i>, <i>DataGrid error 6</i></td>
                            <td>Tree data has a cycle</td>
                            <td>Remove the cycle: a row cannot be its own ancestor</td>
                        </tr>
                        <tr>
                            <td><i>DataGrid error 124</i></td>
                            <td>A row holds its level in one byte, so deeper rows are shown at level 256</td>
                            <td>Keep the tree below 256 levels</td>
                        </tr>
                        <tr>
                            <td><i>DataGrid error 4</i></td>
                            <td>A server tree cannot tell which rows have children</td>
                            <td>Set <i>hasChildrenKey</i> to a field that is truthy for a row with children</td>
                        </tr>
                        <tr>
                            <td><i>DataGrid error 3</i>, <i>DataGrid error 7</i>, <i>DataGrid error 16</i></td>
                            <td>An expand all was asked of a server source, which would request every row or group</td>
                            <td>Open rows or groups one at a time, or set the expanded keys</td>
                        </tr>
                        <tr>
                            <td><i>DataGrid error 11</i></td>
                            <td>A saved pivot names a field that has no column</td>
                            <td>Save the pivot again, or declare the column</td>
                        </tr>
                        <tr>
                            <td><i>DataGrid error 39</i>, <i>DataGrid error 40</i></td>
                            <td>An export was asked for rows the grid does not hold</td>
                            <td>Export the loaded view, or export on the server</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h4>Layout, accessibility, state and workers</h4>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Code or message starts with</th>
                            <th>What it means</th>
                            <th>Fix</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>DataGrid error 125</i></td>
                            <td>The compute worker did not start, for example under a content security policy that blocks <i>blob:</i> workers. Sorting and filtering run in slices on the main thread</td>
                            <td>Host the worker file and pass <i>workerUrl</i>, or allow <i>worker-src blob:</i>; see Large data</td>
                        </tr>
                        <tr>
                            <td><i>DataGrid error 126</i></td>
                            <td>A job in the worker failed; the grid keeps the previous order</td>
                            <td>Check the console for the error that follows</td>
                        </tr>
                        <tr>
                            <td><i>DataGrid error 97</i>, <i>DataGrid error 128</i></td>
                            <td>The worker was created where <i>Worker</i> does not exist, or its file was loaded on a page</td>
                            <td>Create the worker only in a browser, and load <i>datagrid-worker.mjs</i> as a worker, not as a script</td>
                        </tr>
                        <tr>
                            <td><i>DataGrid error 127</i></td>
                            <td>The page refused a Trusted Types policy of the grid, and the message names it</td>
                            <td>List the policy in <i>trusted-types</i>, with <i>'allow-duplicates'</i> for a second copy of the library</td>
                        </tr>
                        <tr>
                            <td><i>DataGrid error 27</i>, <i>DataGrid error 87</i></td>
                            <td>The worker received a job it does not know or a job without its input</td>
                            <td>Use a worker file of the same version as the grid</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h4>Import and files</h4>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Code or message starts with</th>
                            <th>What it means</th>
                            <th>Fix</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>DataGrid error 32</i>, <i>DataGrid error 34</i>, <i>DataGrid error 35</i>, <i>DataGrid error 37</i>, <i>DataGrid error 143</i></td>
                            <td>An import or export helper got an argument of the wrong shape</td>
                            <td>Pass what the message names: for <i>parseCsv</i> the text of the file, for <i>readXlsx</i> a <i>Uint8Array</i>, an <i>ArrayBuffer</i> or a <i>Blob</i></td>
                        </tr>
                        <tr>
                            <td><i>DataGrid error 36</i></td>
                            <td>The text has more cells than <i>maxCells</i> allows</td>
                            <td>Raise <i>maxCells</i> when the text is trusted</td>
                        </tr>
                        <tr>
                            <td>
                                <i>DataGrid error 133</i>, <i>DataGrid error 134</i>, <i>DataGrid error 135</i>, <i>DataGrid error 136</i>, <i>DataGrid error 138</i>, <i>DataGrid error 139</i>, <i>DataGrid error 141</i>, <i>DataGrid error 147</i>,
                                <i>DataGrid error 148</i>
                            </td>
                            <td>The file read by <i>readXlsx</i> is damaged or is not a workbook, or it has no sheet of that name</td>
                            <td>Check the file, and the sheet name passed to the reader</td>
                        </tr>
                        <tr>
                            <td>
                                <i>DataGrid error 137</i>, <i>DataGrid error 140</i>, <i>DataGrid error 142</i>, <i>DataGrid error 145</i>, <i>DataGrid error 146</i>, <i>DataGrid error 149</i>, <i>DataGrid error 150</i>, <i>DataGrid error 151</i>,
                                <i>DataGrid error 152</i>, <i>DataGrid error 153</i>, <i>DataGrid error 154</i>, <i>DataGrid error 155</i>
                            </td>
                            <td>A limit of the workbook reader was reached; these limits protect against files that expand far beyond their size</td>
                            <td>Import a smaller file, or split the sheet</td>
                        </tr>
                        <tr>
                            <td><i>DataGrid error 132</i></td>
                            <td><i>DecompressionStream</i> is not in this runtime</td>
                            <td>Use a current browser or Node release</td>
                        </tr>
                        <tr>
                            <td><i>DataGrid error 144</i></td>
                            <td>The abort signal passed to the import fired</td>
                            <td>Start the import again</td>
                        </tr>
                        <tr>
                            <td><i>DataGrid error 28</i>, <i>DataGrid error 29</i>, <i>DataGrid error 30</i>, <i>DataGrid error 31</i></td>
                            <td><i>readArrowIpc</i> met a message it cannot read: the data is cut short, damaged, or compressed in a way the reader does not support</td>
                            <td>Read the reason after the colon; the file may be cut short or damaged, or use a compression the reader lacks</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h4>Angular parts</h4>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Code or message starts with</th>
                            <th>What it means</th>
                            <th>Fix</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>DataGrid error 107</i>, <i>DataGrid error 109</i></td>
                            <td>The function was called outside the part whose context it reads</td>
                            <td>Call it in the constructor or a field of a component placed inside <i>p-data-grid-root</i>, or inside <i>p-data-grid-cell</i> for the cell</td>
                        </tr>
                        <tr>
                            <td><i>DataGrid error 111</i></td>
                            <td>A body written with the directives lacks the zone, the outlet or the spacer</td>
                            <td>Add <i>pDataGridRenderZone</i> with a <i>pDataGridRowOutlet</i> in it, and a <i>pDataGridSpacer</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="troubleshooting-error-codes">Error codes</h3>
            <p>
                The grid writes an error as a code, so a thrown error or a reported plugin failure reads <i>DataGrid error 12</i>. When the message fills in values, they follow the code after a colon, separated by <i>|</i>, in the order of the
                placeholders: <i>DataGrid error 12: server</i>.
            </p>
            <p>A code never changes and is never given to another message. The table lists each code with its message; <i>&#123;0&#125;</i>, <i>&#123;1&#125;</i> and so on stand for the values of a message, in order.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Code</th>
                            <th>Message</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td>1</td>
                            <td><i>DataGrid plugin "&#123;0&#125;" is not installed.</i></td>
                        </tr>
                        <tr>
                            <td>2</td>
                            <td><i>DataGrid plugin "&#123;0&#125;" cannot touch the "&#123;1&#125;" slice.</i></td>
                        </tr>
                        <tr>
                            <td>3</td>
                            <td><i>A tree that takes its rows from a server cannot open every row at once, because that asks the server for every row. Open rows one at a time or set the expanded keys.</i></td>
                        </tr>
                        <tr>
                            <td>4</td>
                            <td><i>A tree on a server data source needs hasChildrenKey: the field that is truthy on a row with children, which the grid asks the data source for when the row opens.</i></td>
                        </tr>
                        <tr>
                            <td>5</td>
                            <td><i>DataGrid tree data holds a row that is its own ancestor; tree data must not contain cycles.</i></td>
                        </tr>
                        <tr>
                            <td>6</td>
                            <td><i>DataGrid tree node "&#123;0&#125;" is its own ancestor; tree data must not contain cycles.</i></td>
                        </tr>
                        <tr>
                            <td>7</td>
                            <td><i>A pivot that takes its rows from a server cannot open every group at once, because that asks the server for every group. Open groups one at a time or set the expanded keys.</i></td>
                        </tr>
                        <tr>
                            <td>8</td>
                            <td><i>The saved pivot needs an active flag and a list of row fields.</i></td>
                        </tr>
                        <tr>
                            <td>9</td>
                            <td><i>The saved pivot columns must be field names or &#123; field, order &#125;.</i></td>
                        </tr>
                        <tr>
                            <td>10</td>
                            <td><i>The saved pivot values must be &#123; field, aggregation &#125; with a named aggregation.</i></td>
                        </tr>
                        <tr>
                            <td>11</td>
                            <td><i>The saved pivot names the field "&#123;0&#125;", which no column has.</i></td>
                        </tr>
                        <tr>
                            <td>12</td>
                            <td><i>The saved pivot left out the values of "&#123;0&#125;", whose aggregation is a function and cannot be saved.</i></td>
                        </tr>
                        <tr>
                            <td>14</td>
                            <td><i>DataGrid plugin "&#123;0&#125;" contributes to "&#123;1&#125;"; a point is one of &#123;2&#125;.</i></td>
                        </tr>
                        <tr>
                            <td>15</td>
                            <td><i>DataGrid plugin "&#123;0&#125;" contributes "&#123;1&#125;" to "&#123;2&#125;" twice.</i></td>
                        </tr>
                        <tr>
                            <td>16</td>
                            <td><i>A grid that takes its rows from a server cannot open every group at once, because that asks the server for every row. Open groups one at a time or set expandedGroups.</i></td>
                        </tr>
                        <tr>
                            <td>17</td>
                            <td><i>getRows must resolve to &#123; rows &#125; with a list of rows and, when given, a whole rowCount of 0 or more.</i></td>
                        </tr>
                        <tr>
                            <td>18</td>
                            <td><i>pivotColumns must be a list of columns that each carry a list of keys.</i></td>
                        </tr>
                        <tr>
                            <td>19</td>
                            <td><i>The row filter reads row objects, and this source has none; add rowProxyPlugin() for a columnar source. Every row stays.</i></td>
                        </tr>
                        <tr>
                            <td>20</td>
                            <td><i>The row filter threw; the rows it throws on are not shown.</i></td>
                        </tr>
                        <tr>
                            <td>21</td>
                            <td><i>setRanges takes cell ranges.</i></td>
                        </tr>
                        <tr>
                            <td>22</td>
                            <td><i>DataGrid command "&#123;0&#125;" did not run: &#123;1&#125;. list() names the arguments of every command.</i></td>
                        </tr>
                        <tr>
                            <td>25</td>
                            <td><i>The filter function "&#123;0&#125;" threw; the rows it throws on match nothing.</i></td>
                        </tr>
                        <tr>
                            <td>26</td>
                            <td><i>setGlobalFilter takes a text, a number, or null to clear it.</i></td>
                        </tr>
                        <tr>
                            <td>27</td>
                            <td><i>Unknown DataGrid job "&#123;0&#125;".</i></td>
                        </tr>
                        <tr>
                            <td>28</td>
                            <td><i>DataGrid Arrow reader: &#123;0&#125;</i></td>
                        </tr>
                        <tr>
                            <td>29</td>
                            <td><i>DataGrid Arrow reader: ZSTD frame &#123;0&#125;.</i></td>
                        </tr>
                        <tr>
                            <td>30</td>
                            <td><i>DataGrid Arrow reader: LZ4 frame &#123;0&#125;.</i></td>
                        </tr>
                        <tr>
                            <td>31</td>
                            <td><i>DataGrid Arrow reader: a vector of &#123;0&#125; elements runs past the end of its message</i></td>
                        </tr>
                        <tr>
                            <td>32</td>
                            <td><i>writeXlsx takes a sheet of &#123; name, columns, rowCount, row &#125;.</i></td>
                        </tr>
                        <tr>
                            <td>33</td>
                            <td><i>An Excel sheet holds &#123;0&#125; columns; "&#123;1&#125;" has &#123;2&#125;.</i></td>
                        </tr>
                        <tr>
                            <td>34</td>
                            <td><i>csvLines takes &#123; fields, header, rowCount, cell &#125;.</i></td>
                        </tr>
                        <tr>
                            <td>35</td>
                            <td><i>parseCsv takes the text of a CSV file, not &#123;0&#125;.</i></td>
                        </tr>
                        <tr>
                            <td>36</td>
                            <td><i>The CSV holds more than &#123;0&#125; cells; raise the maxCells option if the text is trusted.</i></td>
                        </tr>
                        <tr>
                            <td>37</td>
                            <td><i>writeZip takes a list of &#123; name, data &#125; entries.</i></td>
                        </tr>
                        <tr>
                            <td>38</td>
                            <td><i>The selected ranges share no rows or columns, so they cannot be exported together. Select ranges over the same rows or the same columns.</i></td>
                        </tr>
                        <tr>
                            <td>39</td>
                            <td><i>A pivot cannot export a selection, because its rows are totals and not the rows that were selected.</i></td>
                        </tr>
                        <tr>
                            <td>40</td>
                            <td><i>A server view with a pivot, a select all, a collapsed group or unloaded rows cannot be exported.</i></td>
                        </tr>
                        <tr>
                            <td>41</td>
                            <td><i>The valueFormatter of the column "&#123;0&#125;" threw: &#123;1&#125;</i></td>
                        </tr>
                        <tr>
                            <td>42</td>
                            <td><i>DataGrid plugin "&#123;0&#125;" reads self.&#123;1&#125; while it is being set up; read it inside a method.</i></td>
                        </tr>
                        <tr>
                            <td>43</td>
                            <td><i>DataGrid plugin "&#123;0&#125;" reads previous and there is no plugin below it; previous is the plugin of the same name earlier in the list.</i></td>
                        </tr>
                        <tr>
                            <td>44</td>
                            <td><i>it requires "&#123;0&#125;", which failed to install</i></td>
                        </tr>
                        <tr>
                            <td>45</td>
                            <td><i>declares the command "&#123;0&#125;" but its install does not register it</i></td>
                        </tr>
                        <tr>
                            <td>46</td>
                            <td><i>install returned a promise; an install sets the plugin up synchronously and returns its API</i></td>
                        </tr>
                        <tr>
                            <td>47</td>
                            <td><i>it returned &#123;0&#125;; return the input, or a row index made with rowIndex()</i></td>
                        </tr>
                        <tr>
                            <td>48</td>
                            <td><i>it returned a row index of &#123;0&#125; rows over an order of &#123;1&#125;</i></td>
                        </tr>
                        <tr>
                            <td>52</td>
                            <td><i>DataGrid plugin "&#123;0&#125;": &#123;1&#125;</i></td>
                        </tr>
                        <tr>
                            <td>53</td>
                            <td><i>DataGrid plugin "&#123;0&#125;" registers the command "&#123;1&#125;"; a command is named "&#123;0&#125;.name".</i></td>
                        </tr>
                        <tr>
                            <td>54</td>
                            <td><i>DataGrid command "&#123;0&#125;" is registered twice.</i></td>
                        </tr>
                        <tr>
                            <td>55</td>
                            <td><i>DataGrid plugins "&#123;0&#125;" both write the "&#123;1&#125;" slice.</i></td>
                        </tr>
                        <tr>
                            <td>56</td>
                            <td><i>DataGrid plugin "&#123;0&#125;" names the stage "&#123;1&#125;"; a stage is one of &#123;2&#125;.</i></td>
                        </tr>
                        <tr>
                            <td>57</td>
                            <td><i>[DataGrid] Plugin "&#123;0&#125;" was not installed: &#123;1&#125;</i></td>
                        </tr>
                        <tr>
                            <td>58</td>
                            <td><i>DataGrid plugin "&#123;0&#125;" owns "&#123;1&#125;" and failed to install</i></td>
                        </tr>
                        <tr>
                            <td>59</td>
                            <td><i>DataGrid plugins must be created with defineDataGridPlugin.</i></td>
                        </tr>
                        <tr>
                            <td>60</td>
                            <td><i>DataGrid plugin name "&#123;0&#125;" must be one word without dots or spaces.</i></td>
                        </tr>
                        <tr>
                            <td>61</td>
                            <td><i>DataGrid plugin "&#123;0&#125;" was built for plugin API &#123;1&#125;&#123;2&#125; and this grid runs &#123;3&#125;.</i></td>
                        </tr>
                        <tr>
                            <td>62</td>
                            <td><i>DataGrid plugin "&#123;0&#125;" requires "&#123;1&#125;", which is not installed.</i></td>
                        </tr>
                        <tr>
                            <td>63</td>
                            <td><i>DataGrid plugin "&#123;0&#125;" conflicts with "&#123;1&#125;".</i></td>
                        </tr>
                        <tr>
                            <td>64</td>
                            <td><i>DataGrid plugin "&#123;0&#125;" binds keys in the "&#123;1&#125;" context; a context is grid, header or body.</i></td>
                        </tr>
                        <tr>
                            <td>65</td>
                            <td><i>DataGrid plugins "&#123;0&#125;" and "&#123;1&#125;" both bind "&#123;2&#125;" in the "&#123;3&#125;" context.</i></td>
                        </tr>
                        <tr>
                            <td>66</td>
                            <td><i>DataGrid plugins have a requires cycle: &#123;0&#125;.</i></td>
                        </tr>
                        <tr>
                            <td>67</td>
                            <td><i>DataGrid plugin "&#123;0&#125;" does not work with dataMode "&#123;1&#125;"; it supports &#123;2&#125;. Remove it from the grid's plugins or use the matching dataMode.</i></td>
                        </tr>
                        <tr>
                            <td>68</td>
                            <td><i>DataGrid plugins "&#123;0&#125;" and "&#123;1&#125;" cannot be used together with dataMode "&#123;2&#125;".</i></td>
                        </tr>
                        <tr>
                            <td>69</td>
                            <td><i>DataGrid view index &#123;0&#125; is outside 0..&#123;1&#125;.</i></td>
                        </tr>
                        <tr>
                            <td>70</td>
                            <td><i>"&#123;0&#125;" is not a column of this grid.</i></td>
                        </tr>
                        <tr>
                            <td>71</td>
                            <td><i>The state could not be written.</i></td>
                        </tr>
                        <tr>
                            <td>72</td>
                            <td><i>A columnar source changes by a replaced vector.</i></td>
                        </tr>
                        <tr>
                            <td>73</td>
                            <td><i>applyTransaction changes rows in place, which needs liveDataPlugin() among the grid's plugins.</i></td>
                        </tr>
                        <tr>
                            <td>75</td>
                            <td><i>&#123;0&#125; takes &#123;1&#125;.</i></td>
                        </tr>
                        <tr>
                            <td>76</td>
                            <td><i>DataGrid column "&#123;0&#125;" holds whole numbers from &#123;1&#125; to &#123;2&#125;, not &#123;3&#125;.</i></td>
                        </tr>
                        <tr>
                            <td>77</td>
                            <td><i>DataGrid columnar source needs a row count that is a whole number of 0 or more, not &#123;0&#125;.</i></td>
                        </tr>
                        <tr>
                            <td>78</td>
                            <td><i>DataGrid column "&#123;0&#125;" has length &#123;1&#125;, expected &#123;2&#125;.</i></td>
                        </tr>
                        <tr>
                            <td>79</td>
                            <td><i>DataGrid column "&#123;0&#125;" null mask is shorter than the row count.</i></td>
                        </tr>
                        <tr>
                            <td>80</td>
                            <td><i>DataGrid column "&#123;0&#125;" code &#123;1&#125; at row &#123;2&#125; is outside its dictionary.</i></td>
                        </tr>
                        <tr>
                            <td>81</td>
                            <td><i>DataGrid could not read "&#123;0&#125;" of a row and read it as empty: &#123;1&#125;</i></td>
                        </tr>
                        <tr>
                            <td>82</td>
                            <td><i>No DataGrid plugin owns the "&#123;0&#125;" slice.</i></td>
                        </tr>
                        <tr>
                            <td>83</td>
                            <td><i>DataGrid plugin "&#123;0&#125;" cannot write the "&#123;1&#125;" slice owned by "&#123;2&#125;".</i></td>
                        </tr>
                        <tr>
                            <td>84</td>
                            <td><i>A selection is immutable.</i></td>
                        </tr>
                        <tr>
                            <td>85</td>
                            <td><i>The DataGrid was destroyed before the transaction was applied.</i></td>
                        </tr>
                        <tr>
                            <td>86</td>
                            <td><i>The DataGrid worker keeps losing the arrays of a job.</i></td>
                        </tr>
                        <tr>
                            <td>87</td>
                            <td><i>DataGrid job input "&#123;0&#125;" is missing.</i></td>
                        </tr>
                        <tr>
                            <td>88</td>
                            <td><i>A columnar source has to be made by createColumnarSource or readArrowIpc.</i></td>
                        </tr>
                        <tr>
                            <td>89</td>
                            <td><i>A columnar source finds its rows by a column, so dataKey must be a field name, not a function.</i></td>
                        </tr>
                        <tr>
                            <td>90</td>
                            <td><i>dataMode "&#123;0&#125;" takes its rows from a data source, which needs serverPlugin() among the grid's plugins.</i></td>
                        </tr>
                        <tr>
                            <td>91</td>
                            <td><i>DataGrid column "&#123;0&#125;" is not registered.</i></td>
                        </tr>
                        <tr>
                            <td>92</td>
                            <td><i>The &#123;0&#125; policy only accepts the value the grid passes to it.</i></td>
                        </tr>
                        <tr>
                            <td>93</td>
                            <td><i>The selection holds rows this server view has not loaded, and the data source did not return them for the keys of a block request. Answer keys in getRows or export on the server.</i></td>
                        </tr>
                        <tr>
                            <td>94</td>
                            <td>
                                <i
                                    >A grouped or tree server view cannot be exported, because the server returns one level at a time. Pass flat: true to write the rows of a grouped grid flat, with the sort and filters and without group rows, or
                                    export on the server; a tree has no flat form.</i
                                >
                            </td>
                        </tr>
                        <tr>
                            <td>95</td>
                            <td><i>The print table holds markup it does not write: &lt;&#123;0&#125;&#123;1&#125;&#123;2&#125;&gt;.</i></td>
                        </tr>
                        <tr>
                            <td>96</td>
                            <td><i>workerUrl "&#123;0&#125;" is refused: a worker script must come from the same origin as the page.</i></td>
                        </tr>
                        <tr>
                            <td>97</td>
                            <td><i>Web Workers are not available.</i></td>
                        </tr>
                        <tr>
                            <td>98</td>
                            <td><i>DataGrid key binding "&#123;0&#125;" has an empty part.</i></td>
                        </tr>
                        <tr>
                            <td>99</td>
                            <td><i>DataGrid key binding "&#123;0&#125;" names two keys; put the modifiers first, for example "Alt+Shift+K".</i></td>
                        </tr>
                        <tr>
                            <td>100</td>
                            <td><i>DataGrid key binding "&#123;0&#125;" names no key.</i></td>
                        </tr>
                        <tr>
                            <td>101</td>
                            <td><i>&#123;0&#125; must be called inside &lt;&#123;1&#125;&gt;.</i></td>
                        </tr>
                        <tr>
                            <td>102</td>
                            <td><i>useDataGridCell() must be called in a component inside &lt;DataGridCell&gt;.</i></td>
                        </tr>
                        <tr>
                            <td>103</td>
                            <td><i>useDataGridSelection must be called inside &lt;DataGridSelection&gt;.</i></td>
                        </tr>
                        <tr>
                            <td>104</td>
                            <td><i>&lt;&#123;0&#125;&gt; must be rendered inside &lt;DataGridRoot&gt;.</i></td>
                        </tr>
                        <tr>
                            <td>105</td>
                            <td><i>&lt;&#123;0&#125;&gt; must be rendered inside &lt;DataGridTable&gt;, next to &lt;DataGridTbody&gt;.</i></td>
                        </tr>
                        <tr>
                            <td>106</td>
                            <td><i>useDataGridCell must be called inside &lt;DataGridCell&gt;.</i></td>
                        </tr>
                        <tr>
                            <td>107</td>
                            <td><i>injectDataGrid() must be called in a component inside p-data-grid-root.</i></td>
                        </tr>
                        <tr>
                            <td>108</td>
                            <td><i>injectDataGridLocaleText() must be called in a component inside p-data-grid-root.</i></td>
                        </tr>
                        <tr>
                            <td>109</td>
                            <td><i>injectDataGridCell() must be called in a component inside p-data-grid-cell.</i></td>
                        </tr>
                        <tr>
                            <td>110</td>
                            <td><i>pDataGridCellTemplate must be placed inside p-data-grid-cell.</i></td>
                        </tr>
                        <tr>
                            <td>111</td>
                            <td><i>pDataGridTbody needs a pDataGridRenderZone with a pDataGridRowOutlet in it, and a pDataGridSpacer.</i></td>
                        </tr>
                        <tr>
                            <td>112</td>
                            <td><i>A listener wrote to the grid on each of &#123;0&#125; notices in a row.</i></td>
                        </tr>
                        <tr>
                            <td>113</td>
                            <td><i>DataGrid plugin "&#123;0&#125;" failed in process and left no rows in the view: &#123;1&#125;</i></td>
                        </tr>
                        <tr>
                            <td>114</td>
                            <td><i>DataGrid plugin "&#123;0&#125;" failed in process and was skipped: &#123;1&#125;</i></td>
                        </tr>
                        <tr>
                            <td>115</td>
                            <td><i>[DataGrid] A layer of plugin "&#123;0&#125;" was not installed: &#123;1&#125;. The layers below keep serving.</i></td>
                        </tr>
                        <tr>
                            <td>116</td>
                            <td><i>it returned a row index that names row &#123;0&#125;, and the source has &#123;1&#125; rows</i></td>
                        </tr>
                        <tr>
                            <td>117</td>
                            <td><i>DataGrid validateRow returned a promise and the edit was refused; validateRow answers at once, use validate for an asynchronous check.</i></td>
                        </tr>
                        <tr>
                            <td>118</td>
                            <td>
                                <i
                                    >The table container has no height of its own, so it grew with the rows. The grid capped it to &#123;0&#125; px and scrolls inside it. Give the table container a height: a style, a class, or a flex parent that
                                    gives it one.</i
                                >
                            </td>
                        </tr>
                        <tr>
                            <td>119</td>
                            <td>
                                <i
                                    >The grid stylesheet is not loaded, so the page lays the grid out without its styles and rows can make the page millions of pixels tall. Import the theme file and style.css, or set unstyled and bring your own
                                    CSS.</i
                                >
                            </td>
                        </tr>
                        <tr>
                            <td>120</td>
                            <td><i>&#123;0&#125; is ignored: it needs &#123;1&#125;, which this grid does not install.</i></td>
                        </tr>
                        <tr>
                            <td>121</td>
                            <td><i>&#123;0&#125; needs &#123;1&#125;() among the grid's plugins to work.</i></td>
                        </tr>
                        <tr>
                            <td>122</td>
                            <td><i>Plugin "&#123;0&#125;" was not installed: &#123;1&#125;</i></td>
                        </tr>
                        <tr>
                            <td>123</td>
                            <td><i>The state of plugin "&#123;0&#125;" was not saved and is left out: &#123;1&#125;</i></td>
                        </tr>
                        <tr>
                            <td>124</td>
                            <td><i>The tree is deeper than 256 levels. Rows below level 256 are shown at level 256, because a row holds its level in one byte.</i></td>
                        </tr>
                        <tr>
                            <td>125</td>
                            <td><i>The worker could not start, so sorting and filtering run in slices on the main thread. Host the worker and pass workerUrl if a content security policy blocks blob workers.</i></td>
                        </tr>
                        <tr>
                            <td>126</td>
                            <td><i>A background job failed; the grid keeps the previous order.</i></td>
                        </tr>
                        <tr>
                            <td>127</td>
                            <td><i>The page refused the Trusted Types policy "&#123;0&#125;". List it in trusted-types, with 'allow-duplicates' for a second copy.</i></td>
                        </tr>
                        <tr>
                            <td>128</td>
                            <td><i>The worker file was loaded on a page. It must run in a worker, because on a page it would answer every message posted to the window.</i></td>
                        </tr>
                        <tr>
                            <td>129</td>
                            <td>
                                <i
                                    >The plugins of the grid changed after it was made, or were bound after something read its engine, and the grid ignores them. Make a new grid for a new list: put it in an &#64;if or an &#64;for with a track
                                    expression that changes with the list.</i
                                >
                            </td>
                        </tr>
                        <tr>
                            <td>130</td>
                            <td>
                                <i
                                    >The server render found header cells inside a component of your application, and the grid cannot run that component early, so it left aria-colcount and the column tracks out of the markup. Write the header cells
                                    directly in the thead row, or pass columns to the root.</i
                                >
                            </td>
                        </tr>
                        <tr>
                            <td>131</td>
                            <td><i>A stage rewrote input.order in place, which every plugin shares. The grid restored the order and ignored the stage. Copy the order before changing it.</i></td>
                        </tr>
                        <tr>
                            <td>132</td>
                            <td><i>This platform cannot unpack compressed files because DecompressionStream is missing.</i></td>
                        </tr>
                        <tr>
                            <td>133</td>
                            <td><i>A compressed file in the archive is damaged.</i></td>
                        </tr>
                        <tr>
                            <td>134</td>
                            <td><i>The file is not a ZIP archive.</i></td>
                        </tr>
                        <tr>
                            <td>135</td>
                            <td><i>The ZIP directory is damaged.</i></td>
                        </tr>
                        <tr>
                            <td>136</td>
                            <td><i>The ZIP entry "&#123;0&#125;" is damaged.</i></td>
                        </tr>
                        <tr>
                            <td>137</td>
                            <td><i>The file unpacks to more than the limit allows or more than it declares. Raise maxBytes only for a file you trust.</i></td>
                        </tr>
                        <tr>
                            <td>138</td>
                            <td><i>The ZIP entry "&#123;0&#125;" uses a compression this reader does not support.</i></td>
                        </tr>
                        <tr>
                            <td>139</td>
                            <td><i>The ZIP entry "&#123;0&#125;" does not match its checksum, so the file is damaged.</i></td>
                        </tr>
                        <tr>
                            <td>140</td>
                            <td><i>A cell holds more than &#123;0&#125; characters, more than a spreadsheet cell can.</i></td>
                        </tr>
                        <tr>
                            <td>141</td>
                            <td><i>The sheet XML has an unclosed "&#123;0&#125;" tag.</i></td>
                        </tr>
                        <tr>
                            <td>142</td>
                            <td><i>A &#123;0&#125; of the sheet is too large to read.</i></td>
                        </tr>
                        <tr>
                            <td>143</td>
                            <td><i>readXlsx takes the bytes of a workbook: a Uint8Array, an ArrayBuffer or a Blob.</i></td>
                        </tr>
                        <tr>
                            <td>144</td>
                            <td><i>The import was cancelled.</i></td>
                        </tr>
                        <tr>
                            <td>145</td>
                            <td><i>A part of the workbook other than the sheet and its strings holds more than 16 MB.</i></td>
                        </tr>
                        <tr>
                            <td>146</td>
                            <td><i>A file in the workbook is too large to read as text.</i></td>
                        </tr>
                        <tr>
                            <td>147</td>
                            <td><i>The file is not an Excel workbook.</i></td>
                        </tr>
                        <tr>
                            <td>148</td>
                            <td><i>The workbook has no sheet "&#123;0&#125;".</i></td>
                        </tr>
                        <tr>
                            <td>149</td>
                            <td><i>The sheet spans &#123;0&#125; cells, more than the limit allows. For a file you trust, raise the maxCells option.</i></td>
                        </tr>
                        <tr>
                            <td>150</td>
                            <td><i>The workbook holds more than &#123;0&#125; shared strings, more than the limit allows.</i></td>
                        </tr>
                        <tr>
                            <td>151</td>
                            <td><i>The styles define more than &#123;0&#125; number formats.</i></td>
                        </tr>
                        <tr>
                            <td>152</td>
                            <td><i>The styles define more than &#123;0&#125; cell formats, more than a spreadsheet can hold.</i></td>
                        </tr>
                        <tr>
                            <td>153</td>
                            <td><i>The sheet names row &#123;0&#125;, past the 1,048,576 rows a sheet can hold.</i></td>
                        </tr>
                        <tr>
                            <td>154</td>
                            <td><i>The sheet names column &#123;0&#125;, past the 16,384 columns a sheet can hold.</i></td>
                        </tr>
                        <tr>
                            <td>155</td>
                            <td><i>The sheet holds more row tags than the 1,048,576 rows a sheet can hold.</i></td>
                        </tr>
                        <tr>
                            <td>156</td>
                            <td><i>The export was refused because pivot mode is on but failed, so the grid has no pivot columns to write. Clear the grouping of the group plugin or switch pivot mode off, then export again.</i></td>
                        </tr>
                        <tr>
                            <td>157</td>
                            <td><i>The column reads the field "&#123;0&#125;", which the rows do not have. Did you mean "&#123;1&#125;"?</i></td>
                        </tr>
                        <tr>
                            <td>158</td>
                            <td><i>&#123;0&#125; does not work because the &#123;1&#125;() among the plugins comes from &#64;primeui/datagrid-core, which has no parts; import &#123;1&#125; from the adapter package.</i></td>
                        </tr>
                        <tr>
                            <td>159</td>
                            <td><i>The grid has no accessible name, so a screen reader announces it only as a grid. Set ariaLabel or ariaLabelledby on the root, or aria-label or aria-labelledby on the table through pt.</i></td>
                        </tr>
                        <tr>
                            <td>160</td>
                            <td><i>The search read only the rows loaded from the server so far, so matches in rows not loaded yet are not counted. Search on the server, or load every row first, for a complete count.</i></td>
                        </tr>
                        <tr>
                            <td>161</td>
                            <td><i>A body cell reads the field "&#123;0&#125;", which no column of the grid has, so the cell is not placed under a header. Add a header cell or a column for the field, or fix its name.</i></td>
                        </tr>
                        <tr>
                            <td>162</td>
                            <td><i>&#123;0&#125; sits inside &#123;1&#125;, so it is not shown. Place it next to &#123;1&#125;, inside &#123;2&#125;.</i></td>
                        </tr>
                        <tr>
                            <td>163</td>
                            <td><i>&#123;0&#125; does nothing: it needs &#123;1&#125; among the grid's plugins.</i></td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <h3 id="troubleshooting-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/reference'" fragment="accessibility" class="doc-link">Accessibility</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgReferenceTroubleshootingDoc {}
