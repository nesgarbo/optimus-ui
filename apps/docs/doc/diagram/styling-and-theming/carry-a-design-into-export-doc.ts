import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-styling-and-theming-carry-a-design-into-export-doc',
    standalone: true,
    imports: [AppDocSectionText, AppCode],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Rooted export and print capture the selected viewport's rendered templates and CSS. Omit <i>colorScheme</i> to follow the source, or choose <i>'light'</i> or <i>'dark'</i> through <i>baseOptions</i> on the output host. Independent
                controls use <i>options</i> and an explicit <i>source</i>. The panel offers Follow app, Light, and Dark. Leave background at Canvas default to preserve an explicit base background or use the export canvas after mode selection.
            </p>
            <p>
                CSS variables and <i>light-dark()</i> re-evaluate under the export mode. Application bindings such as <i>isDark()</i> retain their captured values and branches. Use CSS tokens for template colors that must change with the export color
                scheme. The live app theme remains unchanged. See Export for supported theme conditions, resources, and failure limits.
            </p>
            <p>Detached portable exports retain explicit paint options. For those calls, supply resolved colors rather than CSS variables:</p>
        </app-docsectiontext>
        <app-code [code]="code1" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Use these options only for detached calls without a source. Declare custom HTML types with <i>customTypes</i> and provide portable body/content adapters. Authored label/symbol paint beats portable theme defaults. A <i>styles</i> entry
                can override supported entity/label paint. Source-backed calls reject <i>theme</i> paint objects and <i>styles</i>, including empty overrides. Keep actual templates for rendered export instead of adding a second representation. See
                Export for detached adapter examples and Print for both preparation paths.
            </p>
        </app-docsectiontext>
    `
})
export class StylingAndThemingCarryADesignIntoExportDoc {
    code1 = {
        typescript: `import type { DiagramExportOptions } from '@openng/optimus-ui/types/diagram';

const reviewOutput: DiagramExportOptions = {
    theme: {
        nodeFill: '#fffdf8',
        nodeStroke: '#79715f',
        connector: '#79715f',
        text: '#292a30',
        surface: '#fffdf8'
    },
    styles: {
        revise: { fill: '#fff0da', stroke: '#9a4d10' },
        'follow-up': { stroke: '#9a4d10' }
    }
};`
    };
}
