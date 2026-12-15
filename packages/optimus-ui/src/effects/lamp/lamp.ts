import { ChangeDetectionStrategy, Component, inject, InjectionToken, input, ViewEncapsulation } from '@angular/core';
import { BaseComponent, PARENT_INSTANCE } from '@openng/optimus-ui/basecomponent';
import { Bind, BindModule } from '@openng/optimus-ui/bind';
import type { LampPassThrough } from '@openng/optimus-ui/types/lamp';
import { LampStyle } from './style/lampstyle';

const LAMP_INSTANCE = new InjectionToken<Lamp>('LAMP_INSTANCE');

/**
 * A glowing lamp light cone (conic gradients, masks and blurs). Pure CSS, no animation.
 * @group Components
 */
@Component({
    selector: 'p-lamp',
    standalone: true,
    imports: [BindModule],
    template: `
        <div [class]="cx('cone')" class="p-lamp-left" [pBind]="ptm('cone')" aria-hidden="true">
            <div [class]="cx('inner')" class="p-lamp-l" [pBind]="ptm('inner')"></div>
            <div [class]="cx('outer')" class="p-lamp-l" [pBind]="ptm('outer')"></div>
        </div>
        <div [class]="cx('cone')" class="p-lamp-right" [pBind]="ptm('cone')" aria-hidden="true">
            <div [class]="cx('outer')" class="p-lamp-r" [pBind]="ptm('outer')"></div>
            <div [class]="cx('inner')" class="p-lamp-r" [pBind]="ptm('inner')"></div>
        </div>
        <div [class]="cx('bottom')" [pBind]="ptm('bottom')" aria-hidden="true"></div>
        <div [class]="cx('glowLarge')" [pBind]="ptm('glowLarge')" aria-hidden="true"></div>
        <div [class]="cx('glowSmall')" [pBind]="ptm('glowSmall')" aria-hidden="true"></div>
        <div [class]="cx('line')" [pBind]="ptm('line')" aria-hidden="true"></div>
        <div [class]="cx('top')" [pBind]="ptm('top')" aria-hidden="true"></div>
        <ng-content />
    `,
    host: { '[class]': "cx('root')", '[style.--lamp-color]': 'color()', '[style.--lamp-bg]': 'backgroundColor()' },
    hostDirectives: [Bind],
    changeDetection: ChangeDetectionStrategy.OnPush,
    encapsulation: ViewEncapsulation.None,
    providers: [LampStyle, { provide: LAMP_INSTANCE, useExisting: Lamp }, { provide: PARENT_INSTANCE, useExisting: Lamp }]
})
export class Lamp extends BaseComponent<LampPassThrough> {
    componentName = 'Lamp';

    $pcLamp: Lamp | undefined = inject(LAMP_INSTANCE, { optional: true, skipSelf: true }) ?? undefined;

    bindDirectiveInstance = inject(Bind, { self: true });

    _componentStyle = inject(LampStyle);

    /**
     * Light color. Defaults to the `--p-lamp-light-color` design token.
     * @group Props
     */
    readonly color = input<string | undefined>(undefined);
    /**
     * Background color the cone blends into. Defaults to the `--p-lamp-background` design token.
     * @group Props
     */
    readonly backgroundColor = input<string | undefined>(undefined);

    onAfterViewChecked(): void {
        this.bindDirectiveInstance.setAttrs(this.ptms(['host', 'root']));
    }
}
