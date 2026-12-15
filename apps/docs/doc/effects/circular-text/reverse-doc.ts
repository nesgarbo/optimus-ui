import { Component } from '@angular/core';
import { CircularText } from '@openng/optimus-ui/effects/circular-text';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'circular-text-reverse-doc',
    standalone: true,
    imports: [CircularText, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p></p>
        </app-docsectiontext>
        <div class="card flex items-center justify-center" style="min-height: 10rem">
            <p-circular-text text="SLOW AND STEADY - " size="9rem" direction="counterclockwise" [spinDuration]="40" class="font-medium" />
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class CircularTextReverseDoc {
    code = {
        html: `<p-circular-text text="SLOW AND STEADY - " size="9rem" direction="counterclockwise" [spinDuration]="40" class="font-medium" />`
    };
}
