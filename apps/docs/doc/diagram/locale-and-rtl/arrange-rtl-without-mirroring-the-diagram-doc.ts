import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-locale-and-rtl-arrange-rtl-without-mirroring-the-diagram-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>
                <i>DiagramEditorUI.dir</i> accepts ltr/rtl and defaults ltr. The shared stylesheet uses logical start/end borders and grid placement under that direction. Collapsed sidebars and themed controls follow their implemented direction
                rules. A no-shell composition needs the host's own <i>dir</i> and logical CSS.
            </p>
            <p>
                World coordinates, port positions, routes and arrow meaning remain unchanged. Horizontal/vertical layout algorithms take their own typed direction options; setting CSS direction does not rerun a layout or reverse a connector. Use
                Pages and layers for navigation and Editor composition for region placement.
            </p>
            <p>Measure text after relevant language/font changes. Keep native input/IME behavior and accessible control names when translating custom node content. See Node UI and UI-parts reference.</p>
        </app-docsectiontext>
    `
})
export class LocaleAndRtlArrangeRtlWithoutMirroringTheDiagramDoc {}
