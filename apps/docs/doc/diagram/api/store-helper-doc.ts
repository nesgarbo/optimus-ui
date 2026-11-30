import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-api-store-helper-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Import <i>injectDiagramStore</i> from <i>&#64;openng/optimus-ui/diagram</i>. It requires a synchronous Angular injection context (<i>assertInInjectionContext</i> runs before anything is allocated), creates one store and reads the
                plain model once. Signals, getters and existing stores are not accepted, and the optional second argument takes the same <i>DiagramStoreOptions</i> as <i>createDiagramStore</i>. An invalid model throws an <i>Error</i> whose message
                lists the core diagnostics with their paths. The <i>DestroyRef</i> of the owner disposes the exact store, so keep that owner alive until its views and controllers detach. Use <i>createDiagramStore(model, options)</i> and your own
                disposal when you want the validation result instead of an exception.
            </p>
        </app-docsectiontext>
    `
})
export class ApiStoreHelperDoc {
    code = {
        typescript: `injectDiagramStore(initialModel: DiagramModel, options?: DiagramStoreOptions): DiagramStore`
    };
}
