import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-keyboard-and-input-labels-and-handles-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Tab to an editable label and press <i>Enter</i>, <i>Space</i> or <i>F2</i> to edit it. In the text field <i>Enter</i> commits, <i>Shift+Enter</i> inserts a line break and <i>Escape</i> discards the draft. Text selection, clipboard
                keys and composing text belong to the field.
            </p>
            <p>
                Tab also reaches the resize and rotation handles of the selected nodes. <i>Enter</i> or <i>Space</i> grows the selection by 10% from the chosen resize anchor, or rotates it by 15° from a rotation handle. Use the inspector for exact
                dimensions or angles. The accessible name of a handle describes its action.
            </p>
            <p>
                Read-only or restricted labels have no edit tab stop. Clicking their text still follows the permitted selection of their owner. A displayed label uses the Diagram context menu, while its active textarea keeps the native text selection
                and the text-editing menu. A keyboard commit or cancel returns the focus to the label that invoked it, and clicking another control keeps the focus on that destination.
            </p>
        </app-docsectiontext>
    `
})
export class KeyboardAndInputLabelsAndHandlesDoc {}
