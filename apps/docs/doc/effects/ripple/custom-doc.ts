import { Component } from '@angular/core';
import { RippleEffect } from '@openng/optimus-ui/effects/ripple';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'ripple-custom-doc',
    standalone: true,
    imports: [RippleEffect, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Fewer, tighter rings in color.</p>
        </app-docsectiontext>
        <div class="card">
            <p-ripple class="block rounded-lg border border-surface" style="height:22rem" [count]="5" [baseSize]="120" [step]="60" color="rgba(99,102,241,0.5)" borderColor="rgba(99,102,241,0.7)" duration="3s">
                <div class="relative flex items-center justify-center text-3xl font-semibold" style="height:22rem">Indigo</div>
            </p-ripple>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class RippleCustomDoc {
    code = {
        html: `<p-ripple class="block rounded-lg border border-surface" style="height:22rem" [count]="5" [baseSize]="120" [step]="60" color="rgba(99,102,241,0.5)" borderColor="rgba(99,102,241,0.7)" duration="3s">
    <div class="relative flex items-center justify-center text-3xl font-semibold" style="height:22rem">Indigo</div>
</p-ripple>`
    };
}
