import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, input, signal, untracked, ViewEncapsulation, InjectionToken } from '@angular/core';
import { prefersReducedMotion, useVisibility } from '@openng/optimus-ui/effects/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import type { WordRotationPassThrough } from '@openng/optimus-ui/types/word-rotation';
import { WordRotationStyle } from './style/wordrotationstyle';

const WORD_ROTATION_INSTANCE = new InjectionToken<WordRotation>('WORD_ROTATION_INSTANCE');

/**
 * Swaps words in place with a vertical slide. The slot is as wide as the longest word, so surrounding text never jumps.
 * @group Components
 */
@Component({
    selector: 'p-word-rotation',
    standalone: true,
    imports: [BindModule],
    template: `@for (word of words(); track $index) {
        <span [class]="cx('word', { active: $index === active(), prev: $index === prev() })" [pBind]="ptm('word')" [attr.aria-hidden]="$index === active() ? null : 'true'">{{ word }}</span>
    }`,
    host: { '[class]': "cx('root')", '[style.--word-rotation-duration]': 'duration() + "ms"' },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [WordRotationStyle, { provide: WORD_ROTATION_INSTANCE, useExisting: WordRotation }, { provide: PARENT_INSTANCE, useExisting: WordRotation }]
})
export class WordRotation extends BaseComponent<WordRotationPassThrough> {
    componentName = 'WordRotation';

    $pcWordRotation: WordRotation | undefined = inject(WORD_ROTATION_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(WordRotationStyle);

    /**
     * Words to rotate through.
     * @group Props
     */
    readonly words = input.required<string[]>();
    /**
     * Milliseconds each word stays.
     * @group Props
     */
    readonly interval = input(2500);
    /**
     * Slide duration in ms.
     * @group Props
     */
    readonly duration = input(500);
    /**
     * Slide downwards instead of upwards.
     * @group Props
     */
    readonly reverse = input(false);

    protected readonly active = signal(0);
    protected readonly prev = signal(-1);
    private timer: ReturnType<typeof setInterval> | undefined;
    private readonly visible = useVisibility(undefined, (v) => (v ? this.start() : clearInterval(this.timer)));

    constructor() {
        super();
        inject(DestroyRef).onDestroy(() => clearInterval(this.timer));
        effect(() => {
            this.words();
            this.interval();
            untracked(() => {
                this.active.set(0);
                this.prev.set(-1);
                if (this.visible()) this.start();
            });
        });
    }

    private start() {
        clearInterval(this.timer);
        if (prefersReducedMotion() || this.words().length < 2) return;
        this.timer = setInterval(() => {
            this.prev.set(this.active());
            this.active.update((i) => (i + 1) % this.words().length);
        }, this.interval());
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
