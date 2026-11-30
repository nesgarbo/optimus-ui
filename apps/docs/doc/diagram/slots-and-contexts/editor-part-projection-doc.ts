import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-slots-and-contexts-editor-part-projection-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The projection regions of the editor parts are described in <a routerLink="/diagram" fragment="copied-ui-parts-projection" class="doc-link">UI Parts</a>: the regions of <i>p-diagram-editor-ui</i>, <i>[diagramSidebarActions]</i>, the
                node header, body and footer regions, and the palette item, empty and status definitions. Leaving out a panel is a valid composition. Unmarked node content goes to the body, and replacing an arbitrary field is not a universal slot.
            </p>
            <p>
                Collapsing a sidebar preserves its projected body rather than destroying its component state. Virtualization can destroy a node view, so saved data must live in the store. See
                <a routerLink="/diagram" fragment="node-ui-and-native-fields-usage" class="doc-link">Node UI</a>, <a routerLink="/diagram" fragment="overlay-templates-usage" class="doc-link">Overlays</a> and
                <a routerLink="/diagram" fragment="ssr-and-lifecycle-usage" class="doc-link">SSR and lifecycle</a>.
            </p>
        </app-docsectiontext>
    `
})
export class SlotsAndContextsEditorPartProjectionDoc {}
