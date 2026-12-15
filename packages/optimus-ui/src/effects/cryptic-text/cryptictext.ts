import { ChangeDetectionStrategy, Component, DestroyRef, effect, ElementRef, inject, input, untracked, viewChild, ViewEncapsulation, InjectionToken } from '@angular/core';
import { createLoop, prefersReducedMotion, useVisibility } from '@openng/optimus-ui/effects/core';
import { scrambleFrame } from './cryptic-text-logic';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import type { CrypticTextPassThrough } from '@openng/optimus-ui/types/cryptic-text';
import { CrypticTextStyle } from './style/cryptictextstyle';

const CRYPTIC_TEXT_INSTANCE = new InjectionToken<CrypticText>('CRYPTIC_TEXT_INSTANCE');

/**
 * Text that decodes from random characters into the real text, left to right.
 * Plays when scrolled into view and, optionally, on hover. The real text stays available to screen readers.
 * @group Components
 */
@Component({
    selector: 'p-cryptic-text',
    standalone: true,
    imports: [BindModule],
    template: `<span [class]="cx('sr')" [pBind]="ptm('sr')">{{ text() }}</span><span #out [class]="cx('text')" [pBind]="ptm('text')" aria-hidden="true"></span>`,
    host: { '[class]': "cx('root')", '(mouseenter)': 'hover() && play()' },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [CrypticTextStyle, { provide: CRYPTIC_TEXT_INSTANCE, useExisting: CrypticText }, { provide: PARENT_INSTANCE, useExisting: CrypticText }]
})
export class CrypticText extends BaseComponent<CrypticTextPassThrough> {
    componentName = 'CrypticText';

    $pcCrypticText: CrypticText | undefined = inject(CRYPTIC_TEXT_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(CrypticTextStyle);

    /**
     * Text to reveal.
     * @group Props
     */
    readonly text = input.required<string>();
    /**
     * Reveal duration in ms.
     * @group Props
     */
    readonly duration = input(800);
    /**
     * Characters used for scrambling.
     * @group Props
     */
    readonly charset = input('ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*+');
    /**
     * Play only the first time it becomes visible.
     * @group Props
     */
    readonly once = input(true);
    /**
     * Replay while hovering.
     * @group Props
     */
    readonly hover = input(true);

    private readonly out = viewChild.required<ElementRef<HTMLElement>>('out');
    private played = false;
    private elapsed = 0;
    private lastScramble = 0;
    private readonly loop = createLoop((dt) => {
        this.elapsed += dt;
        const text = this.text();
        const p = Math.min(this.elapsed / this.duration(), 1);
        if (p >= 1) {
            this.out().nativeElement.textContent = text;
            return this.loop.stop();
        }
        this.lastScramble += dt;
        if (this.lastScramble < 40) return;
        this.lastScramble = 0;
        this.out().nativeElement.textContent = scrambleFrame(text, Math.floor(p * Array.from(text).length), this.charset());
    });
    private readonly visible = useVisibility(undefined, (v) => {
        if (!v) return this.loop.stop();
        if (!this.played || !this.once()) this.play();
    });

    constructor() {
        super();
        inject(DestroyRef).onDestroy(() => this.loop.stop());
        // Show the text, and restart when it changes while visible.
        effect(() => {
            const text = this.text();
            this.out().nativeElement.textContent = text;
            untracked(() => this.visible() && this.play());
        });
    }

    /** Run the decode animation from the start. */
    play() {
        if (prefersReducedMotion()) return;
        this.played = true;
        this.elapsed = this.lastScramble = 0;
        this.loop.start();
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
