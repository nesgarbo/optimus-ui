import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'dg-reference-versioning-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                DataGrid follows <a href="https://semver.org" target="_blank" rel="noopener" class="doc-link">Semantic Versioning</a> from 1.0.0. A patch release fixes behavior, a minor release adds to the public surface, and only a major release
                removes or changes something on it.
            </p>
            <h3 id="versioning-the-public-surface">The public surface</h3>
            <ul>
                <li>The exports of <i>&#64;primeui/angular-datagrid</i> and its <i>parts/*</i> entry points, with their inputs, outputs, template contexts and types.</li>
                <li>The exports of <i>&#64;primeui/datagrid-core</i> from <i>.</i>, <i>/io</i>, <i>/arrow</i> and <i>/host</i>, and of <i>&#64;primeui/datagrid-types</i>.</li>
                <li>The <i>data-scope</i> and <i>data-part</i> attributes and the <i>p-data-grid-*</i> class names that stylesheets and tests select on.</li>
                <li>The <i>--p-data-grid-*</i> custom properties and the stylesheets of <i>&#64;primeui/datagrid-style</i>.</li>
                <li>The number of each error code in <a [routerLink]="'/datagrid/reference'" fragment="troubleshooting" class="doc-link">Troubleshooting</a>; the text of a message can change.</li>
            </ul>
            <p>A minor release can add a part, a prop, an event, a custom property or an element inside a part. A default value changes only in a major release, unless the old value was a bug.</p>
            <h3 id="versioning-outside-the-public-surface">Outside the public surface</h3>
            <p>
                <i>&#64;primeui/datagrid-core/internal</i>, <i>/views</i> and <i>/interaction</i>, every export whose name starts with <i>ɵ</i> or <i>_</i>, and members marked <i>&#64;internal</i> serve the adapters and can change in any release.
                Each adapter depends on the exact core version it was built with, so such a change never breaks an installed adapter. An application that imports these entry points directly carries that risk itself.
            </p>
            <h3 id="versioning-packages-released-together">Packages released together</h3>
            <p>
                <i>&#64;primeui/datagrid-core</i>, <i>&#64;primeui/datagrid-types</i>, <i>&#64;primeui/datagrid-style</i> and the React, Vue and Angular adapters share one version number and are released together. Install the same version of each
                package; a mix of versions is not supported.
            </p>
            <h3 id="versioning-deprecation">Deprecation</h3>
            <p>A deprecated API keeps working until the next major release. It is marked <i>&#64;deprecated</i> in the types, warns once in the console during development, and the changelog names what replaces it.</p>
            <h3 id="versioning-plugins">Plugins</h3>
            <p>
                The built-in plugins and their options are part of the public surface. The contract for writing a plugin, <i>definePlugin</i> and the context it receives, stays experimental through 1.x: a minor release can change it, raises
                <i>DATA_GRID_PLUGIN_API_VERSION</i> when it does, and describes the change in the changelog. A plugin that lists the contract versions it supports in <i>pluginApi</i> stops with error 61 on a grid outside that range, rather than
                failing later. See <a [routerLink]="'/datagrid/reference'" fragment="plugins" class="doc-link">Custom plugin</a>.
            </p>
            <h3 id="versioning-frameworks-and-browsers">Frameworks and browsers</h3>
            <p>
                Support for a Angular major version, or for a browser in <a [routerLink]="'/datagrid'" fragment="browser-support" class="doc-link">Browser Support</a>, is dropped only in a DataGrid major release. Support for a new version arrives in
                a minor release.
            </p>
            <h3 id="versioning-related-docs">Related Docs</h3>
            <ul>
                <li><a [routerLink]="'/datagrid/reference'" fragment="writing-a-host" class="doc-link">Writing a Host</a></li>
                <li><a [routerLink]="'/datagrid/reference'" fragment="troubleshooting" class="doc-link">Troubleshooting</a></li>
                <li><a [routerLink]="'/datagrid/reference'" fragment="licensing" class="doc-link">License Behavior</a></li>
            </ul>
        </app-docsectiontext>
    `
})
export class DgReferenceVersioningDoc {}
