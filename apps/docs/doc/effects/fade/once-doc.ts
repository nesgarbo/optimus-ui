import { Component } from '@angular/core';
import { Fade } from '@openng/optimus-ui/effects/fade';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'fade-once-doc',
    standalone: true,
    imports: [Fade, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Animate only the first time, with a longer duration, an easing and a custom start transform.</p>
        </app-docsectiontext>
        <div class="card">
            <p-fade [animateOnce]="true" duration="1.2s" easing="cubic-bezier(0.16, 1, 0.3, 1)" customTransform="translateY(2rem) scale(0.9)">
                <div class="p-6 rounded-lg border border-surface text-center">Animates once</div>
            </p-fade>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class FadeOnceDoc {
    code = {
        html: `<p-fade [animateOnce]="true" duration="1.2s" easing="cubic-bezier(0.16, 1, 0.3, 1)" customTransform="translateY(2rem) scale(0.9)">
    <div class="p-6 rounded-lg border border-surface text-center">Animates once</div>
</p-fade>`
    };
}
