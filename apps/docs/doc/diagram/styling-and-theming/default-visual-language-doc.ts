import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-styling-and-theming-default-visual-language-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The editor presets share neutral surfaces, subtle shape borders, rounded corners and compact floating controls. Surface and primary theme changes follow the surrounding application, and the editor parts are Optimus UI components. The
                Diagram theme sets <i>fontFamily</i> to <i>inherit</i>, so the canvas, editor and workspace overlays use the font of the surrounding application; <i>--p-diagram-font-family</i> exposes that family for application styling. Saved label
                font families remain authored data, and export font embedding is configured separately.
            </p>
            <p>The defaults are optional CSS. Override the roles on a common ancestor to tune the whole editor without changing the model:</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Node-stroke and node-fill apply consistently to rectangles, ellipses, diamonds and theme-painted symbols. Override node-stroke once to change all of their outlines. Explicit saved symbol paints retain their authored values. The
                card-radius role affects ordinary rectangular nodes only; notation artwork, frames, lanes and compartments keep their geometry. CSS radius does not alter exported geometry; authored rounded shapes belong in a saved symbol.
            </p>
        </app-docsectiontext>
    `
})
export class StylingAndThemingDefaultVisualLanguageDoc {
    code1 = {
        scss: `.product-diagram {
    --p-diagram-border-radius: 0.875rem;
    --p-diagram-overlay-border-radius: 0.75rem;
    --p-content-border-radius: 0.4375rem;
    --p-diagram-node-border-radius: 14px;
}`
    };
}
