import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'gantt-features-performance-worker-worker-api-reference-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>Import both functions from <i>&#64;primeui/angular-gantt/worker</i>.</p>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Declaration</th>
                            <th>Contract</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>installGanttWorkerRuntime(): void</i></td>
                            <td>
                                Registers the calculation message listener in the dedicated module Worker where it runs. Call once during Worker startup. The listener handles calculation, cancellation, and executor disposal messages across the life
                                of the Worker.
                            </td>
                        </tr>
                        <tr>
                            <td><i>createGanttWorkerExecutor(options: &#123; worker: Worker &#125;): GanttExecutor</i></td>
                            <td>
                                Adapts a Worker supplied by the application for use as the Store's <i>executor</i> option. The application owns startup, URL, CSP, and termination. <i>executor.dispose()</i> settles pending requests and detaches
                                listeners.
                            </td>
                        </tr>
                        <tr>
                            <td><i>GanttCalculationContext</i>, <i>GanttCalculationRequest</i>, <i>GanttExecutor</i>, <i>GanttResult</i>, <i>GanttSchedule</i> types</td>
                            <td>
                                Type-only exports on the same entry. <i>GanttExecutor</i> exposes <i>run(request, signal)</i> and <i>dispose()</i>. Store consumers pass the executor to <i>createGanttStore</i> from <i>&#64;primeui/angular-gantt</i>.
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </app-docsectiontext>
    `
})
export class GanttFeaturesPerformanceWorkerWorkerApiReferenceDoc {}
