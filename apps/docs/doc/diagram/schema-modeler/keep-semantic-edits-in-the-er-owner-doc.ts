import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-schema-modeler-keep-semantic-edits-in-the-er-owner-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The store installs <i>createDiagramErModule()</i>. Under the matching root, <i>DiagramErRoot</i> supplies the semantic editor and its status, and the copied inspector receives the selected record ID explicitly. The shell and the
                sidebar only arrange those controls.
            </p>
            <p>
                Entities have distinct header, compartment, field and port IDs, and the three relationships bind primary-key rows to the displayed foreign-key rows. Renaming or reordering a field keeps its identity and its anchors. The delivery-date
                action copies the complete metadata of the entity and calls <i>DiagramErEditor.update</i> through <i>DiagramErRoot.run</i>; it neither writes the store directly nor replaces other entities.
            </p>
            <p>
                The PK, FK, unique and nullable markers are descriptive. A foreign marker and a row binding do not create or propagate a database key, primary fields cannot be nullable in this profile, and completeness warnings help authoring without
                certifying the database.
            </p>
        </app-docsectiontext>
    `
})
export class SchemaModelerKeepSemanticEditsInTheErOwnerDoc {}
