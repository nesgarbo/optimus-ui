import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-geometry-and-measurement-invalidate-and-clean-up-measurements-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Call <i>root.measurements.invalidate(ids?)</i> after an external font/theme/content change whose effect does not resize the observed element. Font loading also invalidates measurements. The service batches DOM reads before geometry
                writes. Explicit invalidation resets paused epochs; model changes and a resize after the quiet interval can begin another epoch too.
            </p>
            <p>
                Mounted node/label registrations unregister when their views are destroyed. Page/session replacement reconciles their ownership. Invalidated offscreen label metrics fall back to portable estimates until remount; intrinsic node sizes
                keep their last known dimensions. Destroying the root disconnects its observers, font listener and scheduled measurement frame. Hiding a sidebar does not destroy it.
            </p>
        </app-docsectiontext>
    `
})
export class GeometryAndMeasurementInvalidateAndCleanUpMeasurementsDoc {}
