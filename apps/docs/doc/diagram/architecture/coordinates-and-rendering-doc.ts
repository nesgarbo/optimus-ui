import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-architecture-coordinates-and-rendering-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Unparented node bounds use page world coordinates. The bounds of a child node are local to its parent. The viewport converts scene geometry into CSS pixels; zoom does not change saved node dimensions. Resizing a parent does not scale
                its children.
            </p>
            <p>
                HTML node content and SVG connectors share the same computed scene. <i>pDiagramNodeDef</i> replaces the content of a node while the runtime keeps control of shape geometry and clipping. Output controls placed under a root capture the
                rendered templates and CSS of its viewport; independent controls accept an explicit <i>source</i>, and detached exports use portable adapters. See
                <a routerLink="/diagram" fragment="export-rendered-templates" class="doc-link">Export</a>.
            </p>
            <p>
                For large graphs, see <a routerLink="/diagram" fragment="virtualization-usage" class="doc-link">Virtualization</a>: the viewport limits how many rich node and connector views it mounts, and aggregate geometry keeps the remaining
                queried records visible.
            </p>
        </app-docsectiontext>
    `
})
export class ArchitectureCoordinatesAndRenderingDoc {}
