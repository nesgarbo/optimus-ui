import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-connector-decorators-theme-paint-and-authored-appearance-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Endpoint decorators use the current connector color; hollow markers and midpoint fills use the Diagram surface/muted tokens. The saved generic decorator has no arbitrary fill/stroke paint member. The example's
                <b>Blue paint override</b> sets <i>--p-diagram-connector</i> on its viewport. That CSS preference is local, survives neither Reset nor serialization, and is separate from the saved dash/cap/graphic. Use deliberate colors that remain
                legible on your application surfaces.
            </p>
            <p>
                Node/symbol artwork and labels have their own authored appearance contracts; see Shapes and Labels. Avoid adding unsupported connector paint fields to a model. A custom rendering adapter must also make its export behavior explicit;
                rendering one HTML view does not automatically customize every export format.
            </p>
        </app-docsectiontext>
    `
})
export class ConnectorDecoratorsThemePaintAndAuthoredAppearanceDoc {}
