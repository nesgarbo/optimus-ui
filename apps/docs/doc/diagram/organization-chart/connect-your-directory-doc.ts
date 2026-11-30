import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-organization-chart-connect-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Replace the sample array with the complete source snapshot of your application, keep the stable IDs and choose explicitly which fields the source owns. Use the load and cancellation contract of the controller for an asynchronous
                transport. The shell, the canvas, the history commands and the directory sidebar still share one root.
            </p>
            <p>
                The example removes its commit subscription and disposes its binding and store on teardown. <i>DiagramLayout</i> owns its controller when the active store or session changes or when the directive is destroyed, and the request epoch of
                the host prevents late completion feedback. No positions or directory changes are saved outside the example.
            </p>
            <p>
                The source above depends on the local <i>editor-example-frame</i> component. It inherits the theme of the host and handles the expansion, the responsive controls and the camera framing around the existing root; these view changes add
                no model history and change no saved position. Opening or closing a sidebar overlays the drawing without resizing or recentering it, and direct canvas selection and container resizing keep your pan and zoom. Use Fit explicitly to
                frame the drawing again. See the pages on data binding, tree layouts, layout execution, drag and drop, history and the UI parts for the smaller cases.
            </p>
        </app-docsectiontext>
    `
})
export class OrganizationChartConnectDoc {}
