import { ChangeDetectionStrategy, Component, inject, InjectionToken, input, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import { useInView } from '@openng/optimus-ui/effects/core';
import type { RetroGridPassThrough } from '@openng/optimus-ui/types/retrogrid';
import { RetroGridStyle } from './style/retrogridstyle';

const RETROGRID_INSTANCE = new InjectionToken<RetroGrid>('RETROGRID_INSTANCE');

/**
 * Infinite 3D perspective grid scrolling toward the viewer. Pure CSS, GPU transforms only.
 * @group Components
 */
@Component({
    selector: 'p-retro-grid',
    standalone: true,
    imports: [BindModule],
    template: `
        <div [class]="cx('stage')" [pBind]="ptm('stage')" aria-hidden="true">
            <div [class]="cx('plane')" [pBind]="ptm('plane')"><div [class]="cx('lines')" [pBind]="ptm('lines')"></div></div>
            <div [class]="cx('fade')" [pBind]="ptm('fade')"></div>
        </div>
        <ng-content />
    `,
    host: {
        '[class]': "cx('root')",
        '[attr.data-paused]': 'inView() ? null : ""',
        '[style.--rg-color]': 'gridColor()',
        '[style.--rg-fade]': 'fadeColor()',
        '[style.--rg-angle]': 'angle()',
        '[style.--rg-cell]': 'cellSize()',
        '[style.--rg-duration]': 'duration()'
    },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [RetroGridStyle, { provide: RETROGRID_INSTANCE, useExisting: RetroGrid }, { provide: PARENT_INSTANCE, useExisting: RetroGrid }]
})
export class RetroGrid extends BaseComponent<RetroGridPassThrough> {
    componentName = 'RetroGrid';

    $pcRetroGrid: RetroGrid | undefined = inject(RETROGRID_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(RetroGridStyle);

    /**
     * Grid line color. Defaults to the `--p-retrogrid-grid-color` design token.
     * @group Props
     */
    readonly gridColor = input<string | undefined>(undefined);
    /**
     * Color at the top and bottom edges, normally the page background. Defaults to the `--p-retrogrid-fade-color` design token.
     * @group Props
     */
    readonly fadeColor = input<string | undefined>(undefined);
    /**
     * Tilt of the grid plane as a CSS angle. Defaults to the `--p-retrogrid-grid-angle` design token.
     * @group Props
     */
    readonly angle = input<string | undefined>(undefined);
    /**
     * Cell size as a CSS length. Defaults to the `--p-retrogrid-grid-size` design token.
     * @group Props
     */
    readonly cellSize = input<string | undefined>(undefined);
    /**
     * Scroll loop duration as a CSS time. Defaults to the `--p-retrogrid-grid-duration` design token.
     * @group Props
     */
    readonly duration = input<string | undefined>(undefined);
    protected readonly inView = useInView();

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
