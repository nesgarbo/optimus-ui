import { DestroyRef, Directive, inject, input, TemplateRef } from '@angular/core';
import type { GanttCellTemplateContext, GanttHeaderTemplateContext, GanttTaskRecord, GanttTaskbarShell, GanttTaskbarTemplateContext } from '@openng/optimus-ui/types/gantt';
import { GANTT_ROOT, type GanttDefinition } from './gantt-context';

/**
 * Native cell content, selected by column ID; without an ID it is the fallback for every column. Declare it inside `<p-gantt-grid>`:
 * `<ng-template pGanttCellDef="owner" let-cell>...</ng-template>`. The implicit variable is the payload `{ actions, column, schedule, task, value }`; a child component can
 * inject `GANTT_CELL_CONTEXT` for the same data as signals. An exact column ID wins over the fallback, and the last declaration wins among equals.
 *
 * @group Components
 */
@Directive({
    selector: '[pGanttCellDef]',
    standalone: true
})
export class GanttCellDef implements GanttDefinition {
    /**
     * Exact column ID; omitted, null or empty selects fallback content.
     * @group Props
     */
    readonly pGanttCellDef = input<string | null>(null);
    /**
     * Portable output representation identity, retained independently of runtime content.
     * @group Props
     */
    readonly pGanttCellDefExportRepresentationId = input<string | undefined>(undefined);
    /**
     * Current typed cell template.
     */
    readonly template = inject<TemplateRef<GanttCellTemplateContext>>(TemplateRef);

    private readonly root = inject(GANTT_ROOT);

    constructor() {
        const remove = this.root.defs.register('cell', this);
        inject(DestroyRef).onDestroy(remove);
    }

    key(): string | null | undefined {
        return this.pGanttCellDef();
    }

    /** The portable output representation identity. */
    exportRepresentationId(): string | undefined {
        return this.pGanttCellDefExportRepresentationId();
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    static ngTemplateContextGuard(_directive: GanttCellDef, _context: unknown): _context is GanttCellTemplateContext {
        return true;
    }
}

/**
 * Header content of the Grid or the Timeline: `pGanttHeaderDef="grid"` or `"timeline"`. The region is required; a header definition without a region is ignored.
 *
 * @group Components
 */
@Directive({
    selector: '[pGanttHeaderDef]',
    standalone: true
})
export class GanttHeaderDef implements GanttDefinition {
    /**
     * Primary structural selector.
     * @group Props
     */
    readonly pGanttHeaderDef = input.required<'grid' | 'timeline'>();
    /**
     * Current typed header template.
     */
    readonly template = inject<TemplateRef<GanttHeaderTemplateContext>>(TemplateRef);

    private readonly root = inject(GANTT_ROOT);

    constructor() {
        const remove = this.root.defs.register('header', this);
        inject(DestroyRef).onDestroy(remove);
    }

    key(): string | null | undefined {
        const region = this.pGanttHeaderDef();
        return region === 'grid' || region === 'timeline' ? region : undefined;
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    static ngTemplateContextGuard(_directive: GanttHeaderDef, _context: unknown): _context is GanttHeaderTemplateContext {
        return true;
    }
}

/**
 * Native taskbar content, selected by task kind; without a kind it is the fallback for every kind. Declare it inside `<p-gantt-timeline>`:
 * `<ng-template pGanttTaskbarDef="task" let-bar>...</ng-template>`. `shell` (`pGanttTaskbarDef="task; shell: 'none'"`) overrides the root's `taskbarShell` for this definition.
 *
 * @group Components
 */
@Directive({
    selector: '[pGanttTaskbarDef]',
    standalone: true
})
export class GanttTaskbarDef implements GanttDefinition {
    /**
     * Exact task kind; omitted, null or empty selects fallback content.
     * @group Props
     */
    readonly pGanttTaskbarDef = input<GanttTaskRecord['kind'] | '' | null>(null);
    /**
     * Portable output representation identity.
     * @group Props
     */
    readonly pGanttTaskbarDefExportRepresentationId = input<string | undefined>(undefined);
    /**
     * Overrides the root's taskbar shell for this definition. Use the `shell` microsyntax key.
     * @group Props
     */
    readonly pGanttTaskbarDefShell = input<GanttTaskbarShell | undefined>(undefined);
    /**
     * Current typed taskbar template.
     */
    readonly template = inject<TemplateRef<GanttTaskbarTemplateContext>>(TemplateRef);

    private readonly root = inject(GANTT_ROOT);

    constructor() {
        const remove = this.root.defs.register('taskbar', this);
        inject(DestroyRef).onDestroy(remove);
    }

    key(): string | null | undefined {
        return this.pGanttTaskbarDef();
    }

    shell(): GanttTaskbarShell | undefined {
        return this.pGanttTaskbarDefShell();
    }

    /** The portable output representation identity. */
    exportRepresentationId(): string | undefined {
        return this.pGanttTaskbarDefExportRepresentationId();
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    static ngTemplateContextGuard(_directive: GanttTaskbarDef, _context: unknown): _context is GanttTaskbarTemplateContext {
        return true;
    }
}
