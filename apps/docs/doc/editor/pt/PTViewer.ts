import APIDoc from '@/doc/apidoc/index.json';
import { AppDocPtViewer, getPTOptions } from '@/components/doc/app.docptviewer';
import { CommonModule } from '@angular/common';
import { Component, signal } from '@angular/core';
import { EditorModule } from '@openng/optimus-ui/editor';

/** The part components of the editor (content, menus, upload zones) share one pass-through interface, which `getPTOptions` cannot look up by component name. */
export const getEditorPartPTOptions = () => {
    const part = (APIDoc as any).editor.types.interfaces.values.find((t) => t.name === 'EditorPartPassThroughOptions');

    return part.props.filter((prop) => !prop.deprecated).map((prop, i) => ({ value: i + 1, label: prop.name, type: prop.type }));
};

@Component({
    selector: 'editor-pt-viewer',
    standalone: true,
    imports: [CommonModule, AppDocPtViewer, EditorModule],
    template: `
        <app-docptviewer [docs]="docs">
            <p-editor-root [(value)]="value" ariaLabel="Pass through example">
                <p-editor-content height="10rem" />
            </p-editor-root>
        </app-docptviewer>
    `
})
export class PTViewer {
    value = signal<string | undefined>('<p>Hover a section name to find its element.</p>');

    docs = [
        {
            data: getPTOptions('Editor'),
            key: 'Editor'
        },
        {
            data: getEditorPartPTOptions(),
            key: 'EditorContent'
        }
    ];
}
