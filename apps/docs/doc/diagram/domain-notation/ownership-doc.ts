import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-domain-notation-ownership-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Factories construct records. Typed editors propose changes through the session and the store, and the installed validators check the initial model and every later write, including controlled synchronization and history. A rejected
                edit reports diagnostics and leaves the saved model unchanged. An incomplete but valid model can commit and keep completeness warnings; a warning count is not an error count.
            </p>
            <p>
                Forms hold drafts apart from saved records and submit typed changes explicitly. Read-only mode and the current content, structure and transform permissions still apply, and Undo and Redo check them again. A pending proposal stays with
                the store or the connection approval path: do not present it as saved. Semantic roots follow a proposal until it settles and drop stale ownership when their store or session changes. The application owns the disposal of the stores and
                registries it supplies, and each demo releases its subscriptions and resources.
            </p>
        </app-docsectiontext>
    `
})
export class DomainNotationOwnershipDoc {}
