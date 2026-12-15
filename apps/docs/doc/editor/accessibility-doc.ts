import { Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'accessibility-doc',
    standalone: true,
    imports: [AppDocSectionText],
    template: ` <app-docsectiontext>
        <h3>Screen Reader</h3>
        <p>
            The editing region is exposed as an ARIA textbox - <i>role="textbox"</i> with <i>aria-multiline="true"</i> - and not only as a native contenteditable, so it has a recognized role. Give every editor a name through <i>ariaLabel</i> or
            <i>ariaLabelledby</i>: an editor with no accessible name is a WCAG 4.1.2 failure. When <i>readonly</i> or <i>disabled</i> is set the region also exposes <i>aria-readonly</i>, and document-mutating commands are blocked even when triggered
            programmatically.
        </p>
        <p>
            While a slash or mention menu is open the region becomes a combobox: <i>role="combobox"</i>, <i>aria-autocomplete="list"</i>, <i>aria-expanded</i> and <i>aria-activedescendant</i> pointing at the highlighted entry, with the popover as a
            <i>listbox</i> of <i>option</i>s. When the menu closes it reverts to a plain textbox. Block, table and navigator menus are not type-ahead comboboxes and stay <i>menu</i> / <i>menuitem</i>.
        </p>
        <p>
            The static toolbar and the floating one are <i>role="toolbar"</i> with an accessible name and an orientation. Toggle buttons announce their state through <i>aria-pressed</i>, and upload progress is wrapped in a <i>role="status"</i> live
            region so progress and errors are announced.
        </p>
        <h3>Keyboard Support</h3>
        <p>
            The slash and mention menus share one popover primitive, so arrow keys, <i>enter</i> and <i>escape</i> behave identically in both, and the active entry is marked with <i>data-p-focus</i> rather than focused outright - the caret has to
            stay in the document while the query is still being typed. Submenus follow the same pattern. Toolbar buttons are native buttons in the standard tab order.
        </p>
        <div class="doc-tablewrapper">
            <table class="doc-table">
                <thead>
                    <tr>
                        <th>Key</th>
                        <th>Function</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td>
                            <span class="inline-flex flex-col">
                                <i class="mb-1">ctrl/cmd + b</i>
                                <i class="mb-1">ctrl/cmd + i</i>
                                <i>ctrl/cmd + u</i>
                            </span>
                        </td>
                        <td>Toggles bold, italic and underline in the content.</td>
                    </tr>
                    <tr>
                        <td>
                            <span class="inline-flex flex-col">
                                <i class="mb-1">ctrl/cmd + z</i>
                                <i class="mb-1">ctrl/cmd + shift + z</i>
                                <i>ctrl + y</i>
                            </span>
                        </td>
                        <td>Steps back and forward through the history.</td>
                    </tr>
                    <tr>
                        <td><i>enter</i></td>
                        <td>Splits the list item. In a slash, mention or toolbar menu, activates the highlighted entry. On a focused toolbar button, activates it.</td>
                    </tr>
                    <tr>
                        <td><i>space</i></td>
                        <td>Activates the focused toolbar button.</td>
                    </tr>
                    <tr>
                        <td>
                            <span class="inline-flex flex-col">
                                <i class="mb-1">tab</i>
                                <i>shift + tab</i>
                            </span>
                        </td>
                        <td>Indents or outdents a list item, and moves between table cells. Elsewhere moves focus through the toolbar buttons.</td>
                    </tr>
                    <tr>
                        <td><i>backspace</i></td>
                        <td>On an empty list item, lifts it out of the list.</td>
                    </tr>
                    <tr>
                        <td>
                            <span class="inline-flex flex-col">
                                <i class="mb-1">up arrow</i>
                                <i>down arrow</i>
                            </span>
                        </td>
                        <td>Moves the highlight through the entries of an open slash, mention or other popover menu.</td>
                    </tr>
                    <tr>
                        <td><i>escape</i></td>
                        <td>Closes any open popover. In a table, clears the multi-cell selection.</td>
                    </tr>
                    <tr>
                        <td><i>shift + arrow</i></td>
                        <td>In a table, extends the multi-cell selection.</td>
                    </tr>
                    <tr>
                        <td>
                            <span class="inline-flex flex-col">
                                <i class="mb-1">delete</i>
                                <i>backspace</i>
                            </span>
                        </td>
                        <td>In a table, clears the contents of the selected cells rather than removing them.</td>
                    </tr>
                    <tr>
                        <td><i>ctrl/cmd + a</i></td>
                        <td>In block mode, selects the current block first and the whole document on the second press.</td>
                    </tr>
                </tbody>
            </table>
        </div>
        <h3>Motion</h3>
        <p>Every editor animation and transition is disabled under <i>prefers-reduced-motion: reduce</i>.</p>
    </app-docsectiontext>`
})
export class AccessibilityDoc {}
