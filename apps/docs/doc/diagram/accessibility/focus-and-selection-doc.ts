import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-accessibility-focus-and-selection-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Focus identifies the graph item that is being navigated and selection identifies the set that is the target of edits. Arrow keys navigate, Space selects and Shift+Space toggles. Escape cancels an interaction and returns to the focus
                of the viewport. The ownership of native input, textarea, select, button and link, and IME composition, bypass the graph key handling, and <i>Tab</i> traverses the controls of the application normally.
            </p>
            <p>
                Virtualization can remove the rich view of a node that is offscreen, while the semantic graph stays in the store. The explorer search and reveal can mount and focus an offscreen target, and hidden, clipped or collapsed items need the
                relevant visibility and ownership behavior. A DOM node that stays mounted is not the persistence contract of a field value: save through <i>pDiagramField</i> or an explicit model action.
            </p>
            <p>
                The search and the relationships of the explorer part give a textual route to selection and reveal, without locating a shape with the pointer. See
                <a routerLink="/diagram" fragment="search-and-reveal-usage" class="doc-link">Search and reveal</a> and <a routerLink="/diagram" fragment="virtualization-usage" class="doc-link">Virtualization</a>.
            </p>
        </app-docsectiontext>
    `
})
export class AccessibilityFocusAndSelectionDoc {}
