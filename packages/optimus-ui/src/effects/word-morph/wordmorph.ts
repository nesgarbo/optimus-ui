import { ChangeDetectionStrategy, Component, DestroyRef, effect, ElementRef, inject, input, untracked, viewChild, ViewEncapsulation, InjectionToken } from '@angular/core';
import { prefersReducedMotion, useVisibility } from '@openng/optimus-ui/effects/core';
import { morphKeyframes } from './word-morph-logic';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import type { WordMorphPassThrough } from '@openng/optimus-ui/types/word-morph';
import { WordMorphStyle } from './style/wordmorphstyle';

const WORD_MORPH_INSTANCE = new InjectionToken<WordMorph>('WORD_MORPH_INSTANCE');

let uid = 0;

/**
 * Cycles through words with a liquid morph (blur plus an SVG threshold filter).
 * Uses the Web Animations API and pauses while off screen or in a hidden tab.
 * @group Components
 */
@Component({
    selector: 'p-word-morph',
    standalone: true,
    imports: [BindModule],
    template: `
        <span #sr [class]="cx('sr')" [pBind]="ptm('sr')"></span>
        <span [class]="cx('stage')" [pBind]="ptm('stage')" aria-hidden="true"> <span #a [class]="cx('word')" [pBind]="ptm('word')"></span><span #b [class]="cx('word')" [pBind]="ptm('word')"></span> </span>
        <svg [class]="cx('svg')" [pBind]="ptm('svg')" aria-hidden="true" focusable="false">
            <defs>
                <filter [attr.id]="id"><feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 255 -140" /></filter>
            </defs>
        </svg>
    `,
    host: { '[class]': "cx('root')" },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [WordMorphStyle, { provide: WORD_MORPH_INSTANCE, useExisting: WordMorph }, { provide: PARENT_INSTANCE, useExisting: WordMorph }]
})
export class WordMorph extends BaseComponent<WordMorphPassThrough> {
    componentName = 'WordMorph';

    $pcWordMorph: WordMorph | undefined = inject(WORD_MORPH_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(WordMorphStyle);

    /**
     * Words to cycle through.
     * @group Props
     */
    readonly words = input.required<string[]>();
    /**
     * Morph duration in ms.
     * @group Props
     */
    readonly morphDuration = input(1000);
    /**
     * Time in ms each word stays still.
     * @group Props
     */
    readonly holdDuration = input(3000);

    protected readonly id = `p-word-morph-${uid++}`;
    protected readonly filter = `url(#${this.id}) blur(0.6px)`;

    private readonly a = viewChild.required<ElementRef<HTMLElement>>('a');
    private readonly sr = viewChild.required<ElementRef<HTMLElement>>('sr');
    private readonly b = viewChild.required<ElementRef<HTMLElement>>('b');
    private front?: HTMLElement;
    private back?: HTMLElement;
    private index = 0;
    private timer: ReturnType<typeof setTimeout> | undefined;
    private busy = false;
    private readonly visible = useVisibility(undefined, (v) => (v ? this.schedule() : clearTimeout(this.timer)));

    constructor() {
        super();
        inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
        effect(() => {
            const words = this.words();
            untracked(() => {
                clearTimeout(this.timer);
                this.front = this.a().nativeElement;
                this.back = this.b().nativeElement;
                this.index = 0;
                this.front.textContent = this.sr().nativeElement.textContent = words[0] ?? '';
                this.front.style.opacity = '1';
                this.back.style.opacity = '0';
                this.back.textContent = words[1 % Math.max(words.length, 1)] ?? '';
                if (this.visible()) this.schedule();
            });
        });
    }

    private schedule() {
        clearTimeout(this.timer);
        if (prefersReducedMotion() || this.words().length < 2 || this.busy) return;
        this.timer = setTimeout(() => this.morph(), this.holdDuration());
    }

    private morph() {
        const { front, back } = this;
        if (!front || !back || this.busy) return;
        const words = this.words();
        const opts: KeyframeAnimationOptions = { duration: this.morphDuration(), easing: 'linear', fill: 'forwards' };
        this.busy = true;
        this.setMorphing(true);
        const anims = [front.animate(morphKeyframes(false), opts), back.animate(morphKeyframes(true), opts)];
        Promise.all(anims.map((x) => x.finished)).then(
            () => {
                this.index = (this.index + 1) % words.length;
                front.style.opacity = '0';
                back.style.opacity = '1';
                anims.forEach((x) => x.cancel());
                front.textContent = words[(this.index + 1) % words.length] ?? '';
                [this.front, this.back] = [back, front];
                this.busy = false;
                this.setMorphing(false);
                this.sr().nativeElement.textContent = words[this.index];
                if (this.visible()) this.schedule();
            },
            () => (this.busy = false)
        );
    }

    private setMorphing(on: boolean) {
        const stage = this.front?.parentElement;
        if (stage) stage.style.filter = on ? this.filter : '';
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
