import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';
import { Code } from '@/domain/code';

@Component({
    selector: 'gantt-features-performance-worker-serve-an-application-built-worker-as-a-static-asset-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>For static deployment, bundle the same <i>gantt.worker.ts</i> as a browser ES module in your asset build. For example, if your application already uses esbuild, emit the file to the directory served as static assets.</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Configure the browser build's <i>assets</i> in <i>angular.json</i> to copy <i>public/</i> to the deployment base if it does not already do so. Use the deployed Worker URL in place of the relative bundler URL. If your asset pipeline
                emits chunks, deploy them with the Worker and preserve their relative paths.
            </p>
        </app-docsectiontext>
        <app-code [code]="code2" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>Serve the module as JavaScript and allow its URL in your Worker CSP. Deploy the Worker from the same package version as the application. Both setups use the application's Worker file and the wrapper import.</p>
        </app-docsectiontext>
    `
})
export class GanttFeaturesPerformanceWorkerServeAnApplicationBuiltWorkerAsAStaticAssetDoc {
    readonly code1: Code = { command: `esbuild src/app/gantt.worker.ts --bundle --platform=browser --format=esm --outfile=public/workers/gantt.worker.mjs` };
    readonly code2: Code = {
        typescript: `const workerUrl = new URL('workers/gantt.worker.mjs', document.baseURI);
const worker = new Worker(workerUrl, { type: 'module' });`
    };
}
