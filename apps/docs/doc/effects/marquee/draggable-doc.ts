import { Component } from '@angular/core';
import { Marquee, MarqueeItem } from '@openng/optimus-ui/effects/marquee';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'marquee-draggable-doc',
    standalone: true,
    imports: [Marquee, MarqueeItem, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Set <i>draggable</i> to let users scrub the strip, and <i>reverse</i> to run it backwards. Dragging moves the animation clock, so it wraps seamlessly.</p>
        </app-docsectiontext>
        <div class="card">
            <p-marquee [duration]="25" [reverse]="true" [draggable]="true" [pauseOnHover]="false" [fade]="true">
                <ng-template pMarqueeItem><span class="rounded-full border border-surface px-4 py-2">Angular</span></ng-template>
                <ng-template pMarqueeItem><span class="rounded-full border border-surface px-4 py-2">Signals</span></ng-template>
                <ng-template pMarqueeItem><span class="rounded-full border border-surface px-4 py-2">Zoneless</span></ng-template>
                <ng-template pMarqueeItem><span class="rounded-full border border-surface px-4 py-2">SSR</span></ng-template>
                <ng-template pMarqueeItem><span class="rounded-full border border-surface px-4 py-2">OnPush</span></ng-template>
                <ng-template pMarqueeItem><span class="rounded-full border border-surface px-4 py-2">Vitest</span></ng-template>
            </p-marquee>
        </div>
        <app-code [code]="code"></app-code>
    `
})
export class MarqueeDraggableDoc {
    code = {
        html: `<p-marquee [duration]="25" [reverse]="true" [draggable]="true">
    <ng-template pMarqueeItem><span class="rounded-full border border-surface px-4 py-2">Angular</span></ng-template>
    <ng-template pMarqueeItem><span class="rounded-full border border-surface px-4 py-2">Signals</span></ng-template>
    <ng-template pMarqueeItem><span class="rounded-full border border-surface px-4 py-2">Zoneless</span></ng-template>
    <ng-template pMarqueeItem><span class="rounded-full border border-surface px-4 py-2">SSR</span></ng-template>
    <ng-template pMarqueeItem><span class="rounded-full border border-surface px-4 py-2">OnPush</span></ng-template>
    <ng-template pMarqueeItem><span class="rounded-full border border-surface px-4 py-2">Vitest</span></ng-template>
</p-marquee>`
    };
}
