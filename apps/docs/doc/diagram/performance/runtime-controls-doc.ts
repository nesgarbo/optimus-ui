import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-performance-runtime-controls-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>DiagramViewport.virtualization</i> defaults to <i>&#123;&#125;</i>. The visibility resolver normalizes the overscan to <i>160</i> CSS pixels, the hysteresis to <i>96</i> CSS pixels, the overview zoom to <i>0.35</i>, the rich node
                cap to <i>160</i> and the connector cap to <i>300</i>. Negative overscan and hysteresis become <i>0</i>. The caps are floored and clamped to <i>4</i> to <i>1000</i> nodes and <i>4</i> to <i>2000</i> connectors. Overscan and hysteresis
                are converted to world space at the current zoom.
            </p>
            <p>
                Selection, focus and editing can pin a bounded set of views, and the remaining queried geometry uses aggregate silhouettes instead of one rich template per record. The cost of rich content depends on its real form, chart, table or
                component work. The graph stays in the store and the spatial index while the views mount again, so persist field values in the model data. Search and reveal use the semantic identity of a record to reach content that is offscreen; see
                <a routerLink="/diagram" fragment="search-and-reveal-usage" class="doc-link">Search and reveal</a> and <a routerLink="/diagram" fragment="virtualization-usage" class="doc-link">Virtualization</a>.
            </p>
            <p>
                Deferred routing yields work and reports its pending and fallback diagnostics through <i>root.routingState()</i>. A layout worker moves the computation of a layout provider; the validation, the application and the routing that follows
                remain separate phases. The built-in cooperative executor runs on the main thread. See <a routerLink="/diagram" fragment="connector-routing-usage" class="doc-link">Connector routing</a> and
                <a routerLink="/diagram" fragment="layout-execution-and-ownership-usage" class="doc-link">Layout execution</a>.
            </p>
        </app-docsectiontext>
    `
})
export class PerformanceRuntimeControlsDoc {}
