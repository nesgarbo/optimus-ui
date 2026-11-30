import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-locale-and-rtl-ui-composition-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>The shell direction arranges UI regions; it does not mirror world coordinates or translate application controls.</p>
            <p>
                Root text overrides control generated Diagram wording. The editor parts take their own copy from the <i>messages</i> input, and your application still owns toolbar titles and captions. Interface direction is a separate layout choice,
                not a translation or graph-mirroring command.
            </p>
        </app-docsectiontext>
    `
})
export class LocaleAndRtlUiCompositionDoc {
    code1 = {
        typescript: `import { DiagramEditorUI } from '@openng/optimus-ui/diagram';`
    };
    code2 = {
        html: `<p-diagram-root #root="pDiagramRoot" [store]="store" pageId="page" [text]="text">
    <p-diagram-editor-ui dir="rtl">
        <!-- Named editor regions -->
    </p-diagram-editor-ui>
</p-diagram-root>`
    };
}
