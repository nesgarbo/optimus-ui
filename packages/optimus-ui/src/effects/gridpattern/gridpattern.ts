import { ChangeDetectionStrategy, Component, inject, InjectionToken, input, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import type { GridpatternPassThrough } from '@openng/optimus-ui/types/gridpattern';
import { GridpatternStyle } from './style/gridpatternstyle';

const GRIDPATTERN_INSTANCE = new InjectionToken<Gridpattern>('GRIDPATTERN_INSTANCE');

/**
 * Square grid background with an edge vignette. Pure CSS.
 * @group Components
 */
@Component({
    selector: 'p-gridpattern',
    standalone: true,
    imports: [BindModule],
    template: `<div [class]="cx('pattern')" [pBind]="ptm('pattern')" aria-hidden="true"><div [class]="cx('fade')" [pBind]="ptm('fade')"></div></div>
        <ng-content />`,
    host: {
        '[class]': "cx('root')",
        '[style.--gp-color]': 'gridColor()',
        '[style.--gp-fade]': 'fadeColor()',
        '[style.--gp-size]': 'cellSize() == null ? null : cellSize() + "px"'
    },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [GridpatternStyle, { provide: GRIDPATTERN_INSTANCE, useExisting: Gridpattern }, { provide: PARENT_INSTANCE, useExisting: Gridpattern }]
})
export class Gridpattern extends BaseComponent<GridpatternPassThrough> {
    componentName = 'Gridpattern';

    $pcGridpattern: Gridpattern | undefined = inject(GRIDPATTERN_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(GridpatternStyle);

    /**
     * Grid line color. Defaults to the `--p-gridpattern-grid-color` design token.
     * @group Props
     */
    readonly gridColor = input<string | undefined>(undefined);
    /**
     * Color the grid fades into at the edges, normally the page background. Defaults to the `--p-gridpattern-fade-color` design token.
     * @group Props
     */
    readonly fadeColor = input<string | undefined>(undefined);
    /**
     * Cell size in px. Defaults to the `--p-gridpattern-grid-size` design token.
     * @group Props
     */
    readonly cellSize = input<number | undefined>(undefined);

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
