import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-theming-authored-colors-doc',
    standalone: true,
    imports: [AppDocSectionText, RouterLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                Symbols can use <i>currentColor</i> for the stroke and <i>nodeFill</i> for the interior that the theme paints, while explicit supported hexadecimal paints keep their authored value. <i>DiagramLabelRecord.font.color</i> accepts an
                opaque sRGB <i>#RGB</i> or <i>#RRGGBB</i> value, and omitting it inherits the theme. Keep an authored foreground readable against the target surface in both color schemes. There is no saved label background field.
            </p>
            <p>
                Export from a rendered source evaluates the CSS of the selected viewport in an isolated render. Omit <i>colorScheme</i> to follow the source, or select <i>'light'</i> or <i>'dark'</i>, and use CSS tokens for the colors that must
                change with that mode. Application bindings such as <i>isDark()</i> keep their captured values and branches. Leave <i>background</i> absent to use the export canvas after the mode is selected.
            </p>
            <p>
                Detached export keeps <i>DiagramExportOptions.theme</i>, the supported <i>styles</i> and the custom-content adapters. Authored label and symbol paint beats the theme defaults, and an explicit <i>styles</i> entry merges afterwards.
                Theme paint objects and <i>styles</i> overrides are rejected for a rendered source instead of being interpreted as CSS. See <a routerLink="/diagram" fragment="export-rendered-templates" class="doc-link">Export</a> for the supported
                CSS scope and the failures.
            </p>
        </app-docsectiontext>
    `
})
export class ThemingAuthoredColorsDoc {}
