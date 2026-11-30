import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AppDocSectionText } from '@/components/doc/app.docsectiontext';

@Component({
    selector: 'diagram-pages-and-layers-edit-doc',
    standalone: true,
    imports: [AppDocSectionText],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <app-docsectiontext>
            <div class="doc-tablewrapper">
                <table class="doc-table">
                    <thead>
                        <tr>
                            <th>Structure command</th>
                            <th>Saved effect and policy</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><i>page-add</i></td>
                            <td>Adds a page and its required initial layer together.</td>
                        </tr>
                        <tr>
                            <td><i>page-update</i></td>
                            <td>Renames the page.</td>
                        </tr>
                        <tr>
                            <td><i>page-remove</i></td>
                            <td>Requires an explicit <i>cascade</i> when the page holds layers or content; incoming navigation references reject the removal.</td>
                        </tr>
                        <tr>
                            <td><i>layer-add</i></td>
                            <td>Adds a layer owned by a valid page.</td>
                        </tr>
                        <tr>
                            <td><i>layer-update</i></td>
                            <td>Changes only <i>name</i>, <i>visible</i> or <i>locked</i>. Omitted flags mean visible and unlocked.</td>
                        </tr>
                        <tr>
                            <td><i>layer-order</i></td>
                            <td>Lists every layer of that page exactly once; the order of the model controls the paint order.</td>
                        </tr>
                        <tr>
                            <td><i>layer-remove</i></td>
                            <td>A nonempty layer needs a different layer of the same page as <i>relocateTo</i>; its contents keep their geometry and their ownership hierarchy.</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p>
                The panels of the library apply an additional UI policy: keep at least one page and one layer, remove a page only after its nodes and connectors are cleared, and choose a relocation for a populated layer. Their availability follows
                the current editor policy. The removal controls live in the management dialog and never cascade through a nonempty page silently. The core allows richer host workflows through the structure commands.
            </p>
            <p>
                Unlocking a layer is allowed under its own saved lock, while the read-only mode of the root and explicit constraints still apply. Unlock before other changes to a locked layer. Hidden layer records stay saved and searchable, but their
                entities are not available for ordinary visible selection or reveal in the explorer. Use the page links page for navigation references, the groups and containers page for parent ownership and the controlled state guide for host-owned
                proposals.
            </p>
        </app-docsectiontext>
    `
})
export class PagesAndLayersEditDoc {}
