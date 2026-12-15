import { Component } from '@angular/core';
import { CircularText } from '@openng/optimus-ui/effects/circular-text';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'circular-text-basic-doc',
    standalone: true,
    imports: [CircularText, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Each letter is rotated around the circle center and the ring rotates with a CSS animation. It pauses off screen.</p>
        </app-docsectiontext>
        <div class="card flex items-center justify-center" style="min-height: 10rem">
            <p-circular-text text="OPTIMUS UI * ANGULAR * EFFECTS * " size="10rem" class="font-semibold tracking-widest" />
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class CircularTextBasicDoc {
    code = {
        html: `<p-circular-text text="OPTIMUS UI * ANGULAR * EFFECTS * " size="10rem" class="font-semibold tracking-widest" />`
    };
}
