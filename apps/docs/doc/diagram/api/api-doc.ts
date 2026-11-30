import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-api-api-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                The API tab of this page is generated from the source of the library by the same mechanism as the other components (<i>build:apidoc</i>). It lists the inputs, outputs and methods of <i>DiagramRoot</i>, <i>DiagramViewport</i> and of
                the main parts: the node definitions, <i>DiagramField</i>, <i>DiagramPort</i>, <i>DiagramCommandButton</i>, <i>DiagramInspector</i>, <i>DiagramUserHandle</i>, <i>DiagramContextMenu</i>, <i>DiagramTooltipTrigger</i> and
                <i>DiagramLayout</i>. The Theming tab lists the design tokens. The sections below write down the contracts that a table cannot show: the defaults, the ownership and the behavior of the root, the viewport and the exports.
            </p>
            <p>
                The portable records, the options and the results are TypeScript types in <i>&#64;openng/optimus-ui/types/diagram</i>, documented by their JSDoc. The generator does not emit tables for them, so the owning guides (<a
                    routerLink="/diagram"
                    fragment="model-usage"
                    class="doc-link"
                    >Model</a
                >, <a routerLink="/diagram" fragment="events-and-commands-usage" class="doc-link">Events and commands</a>) and the types themselves are the reference.
            </p>
            <p>
                <i>DiagramBusRoutingOptions</i> configures <i>DiagramRoutingOptions.bus</i> through <i>sceneOptions.routing</i>. Its optional <i>direction</i> defaults to <i>down</i>, and <i>alignment</i> and <i>connectorIds</i> control the placement
                and the participation of connectors. <i>DiagramRouteDiagnostic</i> includes the code <i>bus-constraint</i> for groups that fall back to ordinary routing. See
                <a routerLink="/diagram" fragment="connector-routing-shared-buses" class="doc-link">Shared buses</a> for usage and a live example.
            </p>
        </app-docsectiontext>
    `
})
export class ApiApiDoc {}
