import { ChangeDetectionStrategy, Component, computed, contentChildren, effect, inject, InjectionToken, input, signal, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import type { BentoGridPassThrough, BentoItemPassThrough } from '@openng/optimus-ui/types/bentogrid';
import { defaultPattern, spanAt } from './bento-logic';
import { BentoGridStyle } from './style/bentogridstyle';
import { BentoItemStyle } from './style/bentoitemstyle';

const BENTO_GRID_INSTANCE = new InjectionToken<BentoGrid>('BENTO_GRID_INSTANCE');
const BENTO_ITEM_INSTANCE = new InjectionToken<BentoItem>('BENTO_ITEM_INSTANCE');

/**
 * One tile of a `p-bento-grid`. Put decorative content in an element marked `pBentoBg`;
 * everything else is the foreground, anchored bottom-left.
 * @group Components
 */
@Component({
    selector: 'p-bento-item',
    standalone: true,
    imports: [BindModule],
    template: `
        <div [class]="cx('background')" [pBind]="ptm('background')"><ng-content select="[pBentoBg]" /></div>
        <div [class]="cx('foreground')" [pBind]="ptm('foreground')"><ng-content /></div>
    `,
    host: { '[class]': "cx('root')", '[style.grid-column]': 'colStyle()', '[style.grid-row]': 'rowStyle()' },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [BentoItemStyle, { provide: BENTO_ITEM_INSTANCE, useExisting: BentoItem }, { provide: PARENT_INSTANCE, useExisting: BentoItem }]
})
export class BentoItem extends BaseComponent<BentoItemPassThrough> {
    componentName = 'BentoItem';

    $pcBentoItem: BentoItem | undefined = inject(BENTO_ITEM_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(BentoItemStyle);

    /**
     * Columns to span. Overrides the grid pattern.
     * @group Props
     */
    readonly colSpan = input<number | undefined>(undefined);
    /**
     * Rows to span. Overrides the grid pattern.
     * @group Props
     */
    readonly rowSpan = input<number | undefined>(undefined);
    /** @internal Spans handed down by the grid pattern. */
    readonly patternCol = signal(1);
    /** @internal */
    readonly patternRow = signal(1);
    protected readonly colStyle = computed(() => {
        const n = this.colSpan() ?? this.patternCol();
        return n > 1 ? `span ${n}` : null;
    });
    protected readonly rowStyle = computed(() => {
        const n = this.rowSpan() ?? this.patternRow();
        return n > 1 ? `span ${n}` : null;
    });

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}

/**
 * Responsive bento layout. Tile spans repeat from `colPattern` / `rowPattern`
 * unless a tile sets its own. Collapses to one column in narrow containers.
 * @group Components
 */
@Component({
    selector: 'p-bento-grid',
    standalone: true,
    imports: [BindModule],
    template: `<ng-content />`,
    host: {
        '[class]': "cx('root')",
        '[style.--bento-columns]': 'columns()',
        '[style.--bento-gap]': 'gap()',
        '[style.--bento-row-height]': 'rowHeight()',
        '[style.--bento-item-radius]': 'itemRadius()'
    },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [BentoGridStyle, { provide: BENTO_GRID_INSTANCE, useExisting: BentoGrid }, { provide: PARENT_INSTANCE, useExisting: BentoGrid }]
})
export class BentoGrid extends BaseComponent<BentoGridPassThrough> {
    componentName = 'BentoGrid';

    $pcBentoGrid: BentoGrid | undefined = inject(BENTO_GRID_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(BentoGridStyle);

    /**
     * Number of columns on wide screens.
     * @group Props
     */
    readonly columns = input(3);
    /**
     * Gap between tiles. Defaults to the `--p-bentogrid-gap` design token.
     * @group Props
     */
    readonly gap = input<string | undefined>(undefined);
    /**
     * Height of one grid row. Defaults to the `--p-bentogrid-row-height` design token.
     * @group Props
     */
    readonly rowHeight = input<string | undefined>(undefined);
    /**
     * Tile corner radius. Defaults to the `--p-bentogrid-item-border-radius` design token.
     * @group Props
     */
    readonly itemRadius = input<string | undefined>(undefined);
    /**
     * Repeating column spans. Empty uses a default for the column count.
     * @group Props
     */
    readonly colPattern = input<number[]>([]);
    /**
     * Repeating row spans.
     * @group Props
     */
    readonly rowPattern = input<number[]>([]);

    private readonly items = contentChildren(BentoItem);

    constructor() {
        super();
        effect(() => {
            const cols = this.columns();
            const cp = this.colPattern().length ? this.colPattern() : defaultPattern(cols);
            const rp = this.rowPattern();
            this.items().forEach((item, i) => {
                item.patternCol.set(spanAt(undefined, cp, i, cols));
                item.patternRow.set(spanAt(undefined, rp, i));
            });
        });
    }

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
