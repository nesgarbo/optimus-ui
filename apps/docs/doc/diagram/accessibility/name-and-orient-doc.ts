import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-accessibility-name-and-orient-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>DiagramViewport.label</i> defaults to <i>'Diagram'</i>. Set a specific label when several diagrams are mounted. The viewport is a <i>role="region"</i> with <i>tabindex="0"</i>, <i>aria-label</i> and a generated
                <i>aria-describedby</i> instruction text, and it has a polite live region for the announcements of the graph. The <i>text</i> input of the root overrides the generated wording with strings or callbacks, and missing overrides use
                <i>ENGLISH_DIAGRAM_TEXT</i>. The editor parts take their texts from the defaults, then from the <i>text</i> record of the root, then from their own <i>messages</i> input.
            </p>
            <p>
                The names of the nodes derive from authored content, such as a title or a label, and fall back to the identity. The port controls use explicit port and node names in the same way. A meaningful label is useful even when a graphic is
                familiar visually. Application buttons, custom forms, tables and charts need their own accessible names and semantics, and the wording of the root does not translate every projected control.
            </p>
        </app-docsectiontext>
    `
})
export class AccessibilityNameAndOrientDoc {}
