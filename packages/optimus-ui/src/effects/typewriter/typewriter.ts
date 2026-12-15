import { ChangeDetectionStrategy, Component, effect, ElementRef, inject, input, untracked, viewChild, ViewEncapsulation, DestroyRef, InjectionToken } from '@angular/core';
import { prefersReducedMotion, useVisibility } from '@openng/optimus-ui/effects/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import type { TypewriterPassThrough } from '@openng/optimus-ui/types/typewriter';
import { TypewriterStyle } from './style/typewriterstyle';

const TYPEWRITER_INSTANCE = new InjectionToken<Typewriter>('TYPEWRITER_INSTANCE');

/**
 * Types words one character at a time, deletes them and moves to the next.
 * The timer only runs while the element is on screen and the tab is visible.
 * @group Components
 */
@Component({
    selector: 'p-typewriter',
    standalone: true,
    imports: [BindModule],
    template: `<span [class]="cx('sr')" [pBind]="ptm('sr')">{{ words().join(', ') }}</span><span #text [class]="cx('text')" [pBind]="ptm('text')" aria-hidden="true"></span
        ><span [class]="cx('cursor')" [pBind]="ptm('cursor')" aria-hidden="true"></span>`,
    host: { '[class]': "cx('root')", '[style.--typewriter-cursor-color]': 'cursorColor()' },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [TypewriterStyle, { provide: TYPEWRITER_INSTANCE, useExisting: Typewriter }, { provide: PARENT_INSTANCE, useExisting: Typewriter }]
})
export class Typewriter extends BaseComponent<TypewriterPassThrough> {
    componentName = 'Typewriter';

    $pcTypewriter: Typewriter | undefined = inject(TYPEWRITER_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(TypewriterStyle);

    /**
     * Words to type, in order.
     * @group Props
     */
    readonly words = input.required<string[]>();
    /**
     * Start over after the last word.
     * @group Props
     */
    readonly loop = input(true);
    /**
     * Milliseconds per typed character.
     * @group Props
     */
    readonly typeSpeed = input(60);
    /**
     * Milliseconds per deleted character.
     * @group Props
     */
    readonly deleteSpeed = input(30);
    /**
     * Pause in ms once a word is fully typed.
     * @group Props
     */
    readonly holdDelay = input(2000);
    /**
     * Pause in ms after a word is deleted.
     * @group Props
     */
    readonly gapDelay = input(300);
    /**
     * Pause in ms before the first character.
     * @group Props
     */
    readonly startDelay = input(0);
    /**
     * Cursor color, any CSS color. Defaults to the `--p-typewriter-cursor-color` design token (the text color).
     * @group Props
     */
    readonly cursorColor = input<string>();

    private readonly text = viewChild.required<ElementRef<HTMLElement>>('text');
    private index = 0;
    private count = 0;
    private deleting = false;
    private started = false;
    private timer: ReturnType<typeof setTimeout> | undefined;
    private readonly visible = useVisibility(undefined, (v) => (v ? this.schedule(this.started ? 0 : this.startDelay()) : clearTimeout(this.timer)));

    constructor() {
        super();
        inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
        effect(() => {
            this.words();
            untracked(() => {
                clearTimeout(this.timer);
                this.index = this.count = 0;
                this.deleting = false;
                this.render();
                if (this.visible()) this.schedule(0);
            });
        });
    }

    private render() {
        const el = this.text().nativeElement;
        const word = this.words()[this.index] ?? '';
        el.textContent = prefersReducedMotion() ? (this.words()[0] ?? '') : Array.from(word).slice(0, this.count).join('');
    }

    private schedule(ms: number) {
        clearTimeout(this.timer);
        if (prefersReducedMotion() || !this.words().length) return;
        this.started = true;
        this.timer = setTimeout(this.step, ms);
    }

    private readonly step = () => {
        const words = this.words();
        const len = Array.from(words[this.index] ?? '').length;
        if (!this.deleting) {
            if (this.count < len) {
                this.count++;
                this.render();
                return this.schedule(this.typeSpeed());
            }
            if (!this.loop() && this.index === words.length - 1) return;
            this.deleting = true;
            return this.schedule(this.holdDelay());
        }
        if (this.count > 0) {
            this.count--;
            this.render();
            return this.schedule(this.deleteSpeed());
        }
        this.deleting = false;
        this.index = (this.index + 1) % words.length;
        this.schedule(this.gapDelay());
    };

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
