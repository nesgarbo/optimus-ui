import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-api-viewport-bindings-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Input</th>
                            <th>Default</th>
                            <th>Meaning</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>label</i></td>
                            <td><i>'Diagram'</i></td>
                            <td>The accessible name of the viewport region.</td>
                        </tr>
                        <tr>
                            <td><i>autoFit</i></td>
                            <td><i>false</i></td>
                            <td>Fits the content once, after the first non-zero measurement.</td>
                        </tr>
                        <tr>
                            <td><i>portHitRadius</i></td>
                            <td><i>22</i></td>
                            <td>Pointer acquisition radius of a connection port, in CSS pixels.</td>
                        </tr>
                        <tr>
                            <td><i>connectorStrokeScaling</i></td>
                            <td><i>'viewport'</i></td>
                            <td><i>'viewport'</i> keeps the connector width in CSS pixels; <i>'world'</i> scales it with the zoom.</td>
                        </tr>
                        <tr>
                            <td><i>edgeLayer</i></td>
                            <td><i>'below'</i></td>
                            <td><i>'below'</i> or <i>'above'</i>: see the paint order below.</td>
                        </tr>
                        <tr>
                            <td><i>layerId</i></td>
                            <td><i>undefined</i></td>
                            <td>The layer that new content goes to, for the parts that insert.</td>
                        </tr>
                        <tr>
                            <td><i>initialFrame</i></td>
                            <td><i>undefined</i></td>
                            <td>A target to frame at first measurement: <i>targetId</i>, <i>detailBelowWidth</i> (600), <i>minZoom</i> (0.9) and <i>padding</i> (16).</td>
                        </tr>
                        <tr>
                            <td><i>virtualization</i></td>
                            <td><i>&#123;&#125;</i></td>
                            <td>The budgets of the rich views: see <a routerLink="/diagram" fragment="performance-runtime-controls" class="doc-link">Performance</a>.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The viewport methods are <i>frame(id, options?)</i>, <i>focus()</i> (also <i>focusViewport()</i>), <i>exportSource()</i> and <i>localPoint(clientX, clientY)</i>. Its <i>visible()</i> signal reports the nodes and connectors that are
                mounted and the queried totals.
            </p>
        </app-docsectiontext>
    `
})
export class ApiViewportBindingsDoc {}
