import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-controlled-state-ownership-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Use <i>[value]="model"</i> for a store that the root owns, with the default configuration. Use <i>injectDiagramStore(initialModel)</i> in an injection context when a managed store must exist before rendering or be shared between
                roots. That helper reads the model once, owns the disposal and takes no store options.
            </p>
            <p>
                Controlled mode, notation modules, a custom history limit and the transaction callbacks use <i>createDiagramStore(model, options)</i> together with <i>[store]="store"</i>. The caller handles the factory result and disposes its store
                after the consumers detach. A root never disposes a store that it was given.
            </p>
            <p>
                Supply exactly one source. <i>[value]</i> is a reload input and has nothing to do with the controlled proposal protocol. Do not echo accepted commit models back into <i>[value]</i>: each new reference starts a fresh store, a fresh
                history and a fresh save baseline. Keep using <i>acknowledge</i> and <i>synchronize</i> for a controlled store.
            </p>
        </app-docsectiontext>
    `
})
export class ControlledStateOwnershipDoc {}
