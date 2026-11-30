import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppCode } from '@/components/doc/app.code';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-drag-and-drop-move-between-owners-doc',
    standalone: true,
    imports: [AppCode, AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <p>An ordinary node-body drag changes position within its current owner. It does not infer a new parent from the node under the pointer. Use a structural command for an application-owned container change:</p>
        </app-docsectiontext>
        <app-code [code]="code" [hideToggleCode]="true" [hideStackBlitz]="true"></app-code>
        <app-docsectiontext>
            <p>
                Reparenting preserves world placement through parent transforms and checks the prospective ownership rules. Use <i>parentId: null</i> to return a node to page space. See containers and ownership for grouping, clipping, collapse,
                pages, layers and destination constraints.
            </p>
            <p>
                Swimlane transfer has its own selected-content handle and public transfer API. Move within a lane with ordinary node movement; move into or out of a lane with the transfer workflow. Invalid headers or a destination that cannot fit the
                content cancel the transfer. Lane records themselves are layout-owned and cannot be moved independently. The Swimlanes guide retains the dedicated transfer examples and exact ownership contract.
            </p>
        </app-docsectiontext>
    `
})
export class DragAndDropMoveBetweenOwnersDoc {
    code = {
        typescript: `const result = root.session().structure.execute({
    kind: 'reparent',
    ids: ['child'],
    parentId: 'destination'
});`
    };
}
