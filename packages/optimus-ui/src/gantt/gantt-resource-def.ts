import { DestroyRef, Directive, inject, input, TemplateRef } from '@angular/core';
import type { GanttResourceRecord, GanttResourceTemplateContext } from '@openng/optimus-ui/types/gantt';
import { GANTT_ROOT, type GanttDefinition } from './gantt-context';

/**
 * Native resource content, selected by resource kind (`work`, `material`, `cost`, `extension`); without a kind it is the fallback. Declare it inside `<p-gantt-resource-panel>`:
 * `<ng-container *pGanttResourceDef="'work'; let row">...</ng-container>`. The implicit variable is the payload `{ actions, load, resource }`; a child component can inject
 * `GANTT_RESOURCE_CONTEXT` for the same data as signals. An exact kind wins over the fallback, and the last declaration wins among equals.
 *
 * @group Components
 */
@Directive({
    selector: '[pGanttResourceDef]',
    standalone: true
})
export class GanttResourceDef implements GanttDefinition {
    /**
     * Exact resource kind; omitted, null or empty selects fallback content.
     * @group Props
     */
    readonly pGanttResourceDef = input<GanttResourceRecord['kind'] | '' | null>(null);
    /**
     * Portable output representation identity.
     * @group Props
     */
    readonly pGanttResourceDefExportRepresentationId = input<string | undefined>(undefined);
    /**
     * Current typed resource template.
     */
    readonly template = inject<TemplateRef<GanttResourceTemplateContext>>(TemplateRef);

    private readonly root = inject(GANTT_ROOT);

    constructor() {
        const remove = this.root.defs.register('resource', this);
        inject(DestroyRef).onDestroy(remove);
    }

    /** The selector key now: the resource kind, or the fallback. */
    key(): string | null | undefined {
        return this.pGanttResourceDef();
    }

    /** The portable output representation identity. */
    exportRepresentationId(): string | undefined {
        return this.pGanttResourceDefExportRepresentationId();
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    static ngTemplateContextGuard(_directive: GanttResourceDef, _context: unknown): _context is GanttResourceTemplateContext {
        return true;
    }
}
