import { Component } from '@angular/core';
import { TracingBeam } from '@openng/optimus-ui/effects/tracing-beam';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'tracing-beam-colors-doc',
    standalone: true,
    imports: [TracingBeam, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Change the gradient with <i>gradient</i> and the unlit rail with <i>trackColor</i>.</p>
        </app-docsectiontext>
        <div class="card">
            <p-tracing-beam [gradient]="['var(--p-orange-500)', 'var(--p-red-500)', 'var(--p-yellow-400)']" activeColor="var(--p-orange-500)">
                @for (n of [1, 2, 3, 4]; track n) {
                    <section class="mb-10">
                        <h3 class="mt-0">Chapter {{ n }}</h3>
                        <p>A beam on the left lights up while this block scrolls through the viewport. It is a scroll-driven CSS animation, so nothing runs on scroll in JavaScript.</p>
                        <div class="rounded border border-surface" style="height: 8rem"></div>
                    </section>
                }
            </p-tracing-beam>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class TracingBeamColorsDoc {
    code = {
        html: `<p-tracing-beam [gradient]="['var(--p-orange-500)', 'var(--p-red-500)', 'var(--p-yellow-400)']" activeColor="var(--p-orange-500)">...</p-tracing-beam>`
    };
}
