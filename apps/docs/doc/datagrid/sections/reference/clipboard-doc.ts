import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'dg-reference-clipboard-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>The rules the clipboard features follow in cases their pages leave out. Start with <a [routerLink]="'/datagrid/clipboard'" fragment="overview" class="doc-link">Clipboard</a>.</p>
            <h3 id="clipboard-copy">Copy</h3>
            <p>See <a [routerLink]="'/datagrid/clipboard'" fragment="copy" class="doc-link">Copy</a>.</p>
            <ul>
                <li>A drag with <i>Ctrl</i> or <i>Cmd</i> held adds another range. Ranges on the same rows are copied side by side, and ranges on the same columns one below the other.</li>
                <li>Ranges that share neither rows nor columns are not copied. The grid announces <i>localeText.rangesNotCopied</i>, keeps the clipboard as it was, and a cut clears nothing.</li>
                <li>Fill and a paste that repeats a short block use the range selected last.</li>
                <li>Marked text that runs from one cell into another copies the grid selection instead of the text.</li>
                <li>The header line is the first line of the text and the first row of the HTML table. Hidden columns have no title in it.</li>
                <li>In Chrome with the developer tools open, <i>Ctrl</i> or <i>Cmd</i> with <i>Shift</i> and <i>C</i> opens the element picker; <i>copyHeaders</i> still works there.</li>
                <li>Cut leaves columns without <i>editable</i> and rows that <i>cellEditable</i> locks as they are. A cleared cell holds <i>null</i> and reaches the edit output with the origin <i>fill</i>.</li>
                <li>Without <i>editingPlugin()</i>, or over the copy limit, cut clears nothing.</li>
                <li>
                    The formula guard also covers the full width forms of <i>=</i>, <i>+</i>, <i>-</i> and <i>&#64;</i>, a tab, a line break, and spaces in front of a sign. A plain signed number such as <i>-5</i> is left as it is, following the OWASP
                    CSV injection guidance.
                </li>
                <li>Values with a tab, a line break or a quote are quoted, so the columns stay in place.</li>
            </ul>
            <h3 id="clipboard-paste">Paste</h3>
            <p>See <a [routerLink]="'/datagrid/clipboard'" fragment="paste" class="doc-link">Paste</a>.</p>
            <ul>
                <li>The text is parsed as tab separated rows, with quoted values and both kinds of line ending.</li>
                <li>The output is named <i>(cellsPaste)</i> so it is not taken for the DOM paste event, which keeps bubbling as usual.</li>
                <li>The paste briefly moves focus to a field hidden from assistive technology, so it is not announced as an edit box.</li>
                <li>On a pinned copy of a row that also appears in the body, the paste starts there and stops at the end of the pinned rows. <i>event.target</i> carries <i>pinned: 'start'</i> or <i>'end'</i>.</li>
                <li>A paste from a grid on the same page reaches <i>(cellEdit)</i> with origin <i>paste</i> and is announced once. Text from elsewhere, or text changed after the copy, is parsed as usual.</li>
                <li>When a block repeats, the paste event and the edit output carry every repeated row.</li>
                <li>An HTML table with no text beside it is read from an inert document that <i>DOMParser</i> builds, so nothing in it runs or loads. Only the text of its cells is kept.</li>
                <li>The Trusted Types policy accepts only the HTML the grid passes while it reads a paste. A page that refuses it still pastes text, and a second copy of the grid on the page needs <i>'allow-duplicates'</i> to read HTML tables.</li>
            </ul>
            <h3 id="clipboard-fill-handle">Fill handle</h3>
            <p>See <a [routerLink]="'/datagrid/clipboard'" fragment="fill-handle" class="doc-link">Fill Handle</a>.</p>
            <ul>
                <li>The handle sits at the bottom end corner of the one selected range, bottom left in a right to left grid.</li>
                <li>The fill grows along the axis the pointer is farther out on, and the grid scrolls near an edge.</li>
                <li>Dates at midnight step by days, so a daylight saving change keeps them at midnight.</li>
                <li>Text with a number keeps the text around it and its zero padding. One such cell continues by 1 on a drag and is copied with <i>Ctrl</i> or <i>Cmd</i> held. Cells whose text around the number differs are copied.</li>
                <li>With <i>Ctrl</i> or <i>Cmd</i> held, one number steps by 1 and one date by a day.</li>
                <li>Each column, or row for a sideways fill, continues its own values.</li>
                <li>A double click reads the column left of the range, or the right one when the left is empty there. A group or detail row ends the block, and nothing happens when no neighbour has a value below the range.</li>
                <li>A double click reads at most 100,000 rows below the range. Double click again to continue.</li>
                <li><i>Ctrl</i> or <i>Cmd</i> with <i>D</i> copies the first row into the rows below; a selection one row tall takes the row above.</li>
                <li>The filled block stays selected, and the polite live region announces the count (<i>cellsFilled</i>). Frozen rows and frozen columns take part like any other cells; group headers and detail panels are passed over.</li>
                <li>The fill is written in the frame after the release. If rows came or went or columns moved before then, it is dropped and <i>dragDiscarded</i> is announced. A key press, paste or press before that frame writes the fill first.</li>
                <li>Without the plugin, the handle and its keys are not in the bundle, and <i>fillHandle</i> reports the missing plugin once.</li>
                <li>The keys are in the <a [routerLink]="'/datagrid/keyboard'" fragment="keys" class="doc-link">key list</a>.</li>
            </ul>
            <h3 id="clipboard-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/clipboard'" fragment="copy" class="doc-link">Copy</a></li>
                <li><a [routerLink]="'/datagrid/clipboard'" fragment="paste" class="doc-link">Paste</a></li>
                <li><a [routerLink]="'/datagrid/clipboard'" fragment="fill-handle" class="doc-link">Fill handle</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgReferenceClipboardDoc {}
