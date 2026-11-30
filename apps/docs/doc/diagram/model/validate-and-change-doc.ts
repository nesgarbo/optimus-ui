import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-model-validate-and-change-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>createDiagramModel()</i> accepts an <i>Omit&lt;DiagramModel, 'schemaVersion'&gt;</i> and assigns the current schema version. <i>createDiagramStore()</i> validates an <i>unknown</i> candidate with its supplied schema version. Both
                return a <i>DiagramResult&lt;T&gt;</i>: narrow on <i>ok</i>, since a success has <i>value</i> and a failure has diagnostics with a <i>code</i>, a JSON Pointer <i>path</i> and a <i>message</i>. Unsupported schema versions, duplicate
                IDs, invalid geometry, ownership cycles and invalid references are failures. Fix the candidate before you replace a working store. The ceilings of the codec are in <i>DIAGRAM_MODEL_LIMITS</i>.
            </p>
            <p>
                <i>getSnapshot()</i>, <i>getRecord()</i> and the scene and session snapshots are readonly. Use a transaction or the relevant editor to change authored state. Serialization round-trips the portable model, not the runtime caches or the
                navigation of the session. An import preview is a detached candidate until an explicit, accepted store transaction installs it.
            </p>
            <p>
                See <a routerLink="/diagram" fragment="events-and-commands-usage" class="doc-link">Events and commands</a>, <a routerLink="/diagram" fragment="history-usage" class="doc-link">History</a>,
                <a routerLink="/diagram" fragment="groups-and-containers-usage" class="doc-link">Groups and containers</a> and <a routerLink="/diagram" fragment="save-and-load-usage" class="doc-link">Save and load</a>.
            </p>
        </app-docsectiontext>
    `
})
export class ModelValidateAndChangeDoc {}
