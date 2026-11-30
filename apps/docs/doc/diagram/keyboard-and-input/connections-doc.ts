import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-keyboard-and-input-connections-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The connection endpoint controls accept Enter and Space, and Escape cancels. Keyboard connection workflows use named ports or body endpoints and the current direction, type and capacity rules. On a selected connector, Tab reaches each
                handle, including the dimmed short-leg controls. Enter or Space on a plus inserts one polyline bend and keeps the focus on the new square. Arrow keys move a bend or a control by one world unit and Shift+Arrow moves it by ten. The
                arrows of an orthogonal segment move it only perpendicular to its world axis, and a key of the wrong axis makes no edit. Delete or Backspace on a focused bend removes only that bend, while the deletion of the selection applies when
                the viewport owns the event. Escape on a handle cancels unfinished pointer input and keeps that handle focused, so the adjustment can be retried. Numeric controls, such as the connector properties of the editor, provide another path
                that does not need dragging.
            </p>
            <p>
                The default context menu uses menu items with ArrowUp, ArrowDown, Home and End navigation. Escape closes it and restores its anchor, and Tab closes it and continues the focus traversal. A custom context-menu template must keep those
                roles and reachable controls. See <a routerLink="/diagram" fragment="overlay-templates-usage" class="doc-link">Overlays</a>.
            </p>
        </app-docsectiontext>
    `
})
export class KeyboardAndInputConnectionsDoc {}
