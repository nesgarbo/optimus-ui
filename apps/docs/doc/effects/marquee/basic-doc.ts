import { Component } from '@angular/core';
import { Marquee, MarqueeItem } from '@openng/optimus-ui/effects/marquee';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'marquee-basic-doc',
    standalone: true,
    imports: [Marquee, MarqueeItem, AppCode, AppDocSectionText],
    template: `
        <app-docsectiontext>
            <p>Wrap each item in an <i>ng-template</i> marked <i>pMarqueeItem</i>. The loop is a Web Animations API animation, so no JS runs per frame. It pauses on hover, off screen and with reduced motion.</p>
        </app-docsectiontext>
        <div class="card">
            <p-marquee [duration]="20" [fade]="true">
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
export class MarqueeBasicDoc {
    code = {
        html: `<p-marquee [duration]="20" [fade]="true">
    <ng-template pMarqueeItem><span class="rounded-full border border-surface px-4 py-2">Angular</span></ng-template>
    <ng-template pMarqueeItem><span class="rounded-full border border-surface px-4 py-2">Signals</span></ng-template>
    <ng-template pMarqueeItem><span class="rounded-full border border-surface px-4 py-2">Zoneless</span></ng-template>
    <ng-template pMarqueeItem><span class="rounded-full border border-surface px-4 py-2">SSR</span></ng-template>
    <ng-template pMarqueeItem><span class="rounded-full border border-surface px-4 py-2">OnPush</span></ng-template>
    <ng-template pMarqueeItem><span class="rounded-full border border-surface px-4 py-2">Vitest</span></ng-template>
</p-marquee>`
    };
}
