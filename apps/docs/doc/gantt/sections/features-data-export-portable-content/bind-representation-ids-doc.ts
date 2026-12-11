import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-data-export-portable-content-bind-representation-ids-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Set <i>content</i> in the report options to bind providers directly to a column, the task bars, or resource content. The demo uses those bindings with the stock Grid and Timeline. Supply matching IDs in <i>representations</i> for
                cells and bars and in <i>resourceRepresentations</i> for the optional resource content.
            </p>
            <p>
                A task provider receives a readonly task, its possible schedule, a column when relevant, and its allocated box. A resource provider receives a readonly resource and load report. Providers return portable text, rectangle, path, or
                local image nodes. The application supplies font and image bytes and keeps providers available until the job settles.
            </p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesDataExportPortableContentBindRepresentationIdsDoc {}
