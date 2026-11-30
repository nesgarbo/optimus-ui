import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
    selector: 'signal-icon',
    template: `@switch (name()) {
        @case ('play') {
            <i class="pi pi-play" aria-hidden="true"></i>
        }
        @case ('stop') {
            <i class="pi pi-stop" aria-hidden="true"></i>
        }
        @case ('expand') {
            <i class="pi pi-expand" aria-hidden="true"></i>
        }
        @case ('times') {
            <i class="pi pi-times" aria-hidden="true"></i>
        }
        @case ('undo') {
            <i class="pi pi-undo" aria-hidden="true"></i>
        }
        @case ('reply') {
            <i class="pi pi-reply" aria-hidden="true"></i>
        }
        @case ('search-minus') {
            <i class="pi pi-search-minus" aria-hidden="true"></i>
        }
        @case ('search-plus') {
            <i class="pi pi-search-plus" aria-hidden="true"></i>
        }
        @case ('arrows-alt') {
            <i class="pi pi-arrows-alt" aria-hidden="true"></i>
        }
        @case ('arrow-up-left') {
            <i class="pi pi-arrow-up-left" aria-hidden="true"></i>
        }
        @case ('sliders-h') {
            <i class="pi pi-sliders-h" aria-hidden="true"></i>
        }
        @case ('refresh') {
            <i class="pi pi-refresh" aria-hidden="true"></i>
        }
    }`,
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { '[style.display]': "'inline-flex'", '[style.width]': "'1rem'", '[style.height]': "'1rem'" }
})
export class SignalIcon {
    readonly name = input('play');
}
