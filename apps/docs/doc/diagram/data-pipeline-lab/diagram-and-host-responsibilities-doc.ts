import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-data-pipeline-lab-responsibilities-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Diagram supplies the Angular node templates, the store and session, typed dynamic ports, connection commands, scene paths, selection, movement, navigation and history. The host creates the store and disposes it on destruction; the
                root manages the session. The join has separate capacity-one Orders and Catalog inputs. Validation has Accepted and Issues outputs, and Accepted fans out to the revenue and order previews. Review triage sends hard rejects to Rejected
                orders. Each output accepts up to four attachments, and nodes cannot be resized, rotated, duplicated or deleted.
            </p>
            <p>
                The consumer owns its node templates, the fixture, ten allowlisted operators, a finite evaluator, the configuration, previews, record lineage and the walkthrough clock. Evaluation follows the saved edges and their named ports and
                never the shape of a connector path. Missing inputs, wrong types, unsupported kinds, capacity violations and cycles stop the whole plan, so no partial result is shown as current. Body and free endpoints remain valid Diagram geometry
                but are not executable inputs here. Imported data and port contracts get the same checks instead of trusting the interactive rules.
            </p>
            <p>
                The join is a left join: unknown SKUs stay visible until validation or triage rejects them. Invalid quantities and unknown SKUs are hard rejects; unavailable products and orders above the saved quantity limit are held for review. The
                authored revenue input receives only Accepted rows, so a type-compatible reconnection from Join can bypass filtering and validation, and its totals describe that edited graph and not a financial policy. Undo restores the authored
                connection.
            </p>
            <p>
                Line totals multiply integer quantities by integer minor-unit prices and grouping adds integer totals; bounds and safe-integer checks prevent inexact arithmetic, and only formatting divides cents. No expression strings, scripts,
                external feeds, plugins or generic execution engine are accepted. The trace emphasis serializes the line and cubic segments of <i>root.scene()</i> in the projected viewport world, so it follows movement, pan, zoom and Undo without
                measuring DOM paths.
            </p>
        </app-docsectiontext>
    `
})
export class DataPipelineLabResponsibilitiesDoc {}
