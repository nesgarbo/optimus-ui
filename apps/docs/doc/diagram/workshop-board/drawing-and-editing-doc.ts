import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-workshop-board-drawing-and-editing-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The toolbar offers rectangles, ellipses, diamonds, text, notes, selection, Pan and Connect. Corner grips resize a selection and a separate control rotates it, and all of them accept keyboard input. <b>Snap &amp; guides</b> is on by
                default and the grid is optional.
            </p>
            <p>
                Click outside a text field to save it; Escape cancels a text edit or an unfinished drawing gesture. Undo and Redo share the history of the model, including drawing, text, styling, arrangement and grouping, and Clear and Reset are
                undoable too.
            </p>
            <p>
                The style controls sit beside the canvas and the arrangement tools stay in the toolbar. On narrow screens the style controls become a scrollable strip above the canvas and the board starts near the first observation, with the section
                links, Pan, zoom and Fit still available.
            </p>
        </app-docsectiontext>
    `
})
export class WorkshopBoardDrawingAndEditingDoc {}
