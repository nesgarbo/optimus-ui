import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-imports-styles-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                There is no stylesheet entry. The structural CSS comes with the components (<i>DiagramStyle</i> for the canvas, <i>DiagramUIStyle</i> for the editor parts) and the colors, sizes and radii come from the <i>diagram</i> tokens of the
                theme preset. The Aura, Lara, Material and Nora presets in <i>&#64;openng/optimus-ui-themes</i> all include them. See <a routerLink="/diagram" fragment="theming-styles" class="doc-link">Theming</a>.
            </p>
            <p>There is no license to register: Diagram is MIT licensed with the rest of Optimus UI.</p>
        </app-docsectiontext>
    `
})
export class ImportsStylesDoc {}
