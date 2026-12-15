import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, input, signal, untracked, ViewEncapsulation, InjectionToken } from '@angular/core';
import { createLoop, prefersReducedMotion, useVisibility } from '@openng/optimus-ui/effects/core';
import { easeOutExpo } from './number-ticker-logic';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import type { NumberTickerPassThrough } from '@openng/optimus-ui/types/number-ticker';
import { NumberTickerStyle } from './style/numbertickerstyle';

const NUMBER_TICKER_INSTANCE = new InjectionToken<NumberTicker>('NUMBER_TICKER_INSTANCE');

/**
 * Counts up (or down) to a value with an eased animation.
 * Starts when scrolled into view, and animates again when the value changes. Formatting uses `Intl.NumberFormat`.
 * @group Components
 */
@Component({
    selector: 'p-number-ticker',
    standalone: true,
    imports: [BindModule],
    template: `<span [class]="cx('sr')" [pBind]="ptm('sr')">{{ ariaLabel() ?? final() }}</span><span [class]="cx('value')" [pBind]="ptm('value')" aria-hidden="true">{{ shown() }}</span>`,
    host: { '[class]': "cx('root')" },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [NumberTickerStyle, { provide: NUMBER_TICKER_INSTANCE, useExisting: NumberTicker }, { provide: PARENT_INSTANCE, useExisting: NumberTicker }]
})
export class NumberTicker extends BaseComponent<NumberTickerPassThrough> {
    componentName = 'NumberTicker';

    $pcNumberTicker: NumberTicker | undefined = inject(NUMBER_TICKER_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(NumberTickerStyle);

    /**
     * Target value.
     * @group Props
     */
    readonly value = input.required<number>();
    /**
     * Value to count from the first time.
     * @group Props
     */
    readonly startAt = input(0);
    /**
     * Animation duration in ms.
     * @group Props
     */
    readonly duration = input(2000);
    /**
     * Text read by screen readers instead of the formatted final value.
     * @group Props
     */
    readonly ariaLabel = input<string | undefined>(undefined);
    /**
     * Locale for number formatting. Defaults to the browser locale.
     * @group Props
     */
    readonly locale = input<string>();
    /**
     * `Intl.NumberFormat` options, for example `{ style: 'currency', currency: 'EUR' }`.
     * @group Props
     */
    readonly formatOptions = input<Intl.NumberFormatOptions>({});
    /**
     * Custom formatter. Overrides locale and options.
     * @group Props
     */
    readonly format = input<(value: number) => string>();

    private readonly formatter = computed(() => {
        const custom = this.format();
        if (custom) return custom;
        const nf = new Intl.NumberFormat(this.locale(), this.formatOptions());
        return (n: number) => nf.format(n);
    });
    protected readonly final = computed(() => this.formatter()(this.value()));
    private readonly current = signal<number | null>(null);
    protected readonly shown = computed(() => this.formatter()(this.current() ?? this.value()));

    private from = 0;
    private to = 0;
    private elapsed = 0;
    private revealed = false;
    private readonly loop = createLoop((dt) => {
        this.elapsed += dt;
        const p = Math.min(this.elapsed / this.duration(), 1);
        this.current.set(this.from + (this.to - this.from) * easeOutExpo(p));
        if (p >= 1) this.loop.stop();
    });
    private readonly visible = useVisibility(undefined, (v) => {
        if (v && !this.revealed) this.run(this.startAt());
        else if (!v) this.loop.stop();
        else if (this.current() !== this.value()) this.loop.start();
    });

    constructor() {
        super();
        inject(DestroyRef).onDestroy(() => this.loop.stop());
        effect(() => {
            const v = this.value();
            untracked(() => {
                if (!this.revealed) return;
                this.run(this.current() ?? v);
            });
        });
    }

    private run(from: number) {
        this.revealed = true;
        this.to = this.value();
        if (prefersReducedMotion()) {
            this.current.set(this.to);
            return;
        }
        this.from = from;
        this.elapsed = 0;
        this.current.set(from);
        this.loop.start();
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
