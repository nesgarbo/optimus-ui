import { Component } from '@angular/core';
import { Meteors } from '@openng/optimus-ui/effects/meteors';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'meteors-custom-doc',
    standalone: true,
    imports: [Meteors, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Change how many meteors fall, their direction and speed.</p>
        </app-docsectiontext>
        <div class="card">
            <p-meteors class="block rounded-lg" style="height:20rem" color="#f472b6" angle="235deg" [count]="45" [minDuration]="1.5" [maxDuration]="5" distance="700px">
                <div class="flex items-center justify-center text-3xl font-semibold" style="height:20rem">Pink rain</div>
            </p-meteors>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class MeteorsCustomDoc {
    code = {
        html: `<p-meteors class="block rounded-lg" style="height:20rem" color="#f472b6" angle="235deg" [count]="45" [minDuration]="1.5" [maxDuration]="5" distance="700px">
    <div class="flex items-center justify-center text-3xl font-semibold" style="height:20rem">Pink rain</div>
</p-meteors>`
    };
}
