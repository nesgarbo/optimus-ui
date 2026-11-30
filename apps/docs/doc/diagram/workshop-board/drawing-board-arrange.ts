import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { DiagramModule, DiagramRoot } from '@openng/optimus-ui/diagram';
import type { DiagramNodeRecord, DiagramReadonly, DiagramStructureCommand } from '@openng/optimus-ui/types/diagram';
import { ButtonDirective } from '@openng/optimus-ui/button';
@Component({
    selector: 'drawing-board-arrange',
    imports: [DiagramModule, ButtonDirective],
    template: `
        <nav aria-label="Board sections">
            @for (section of sections(); track section.id) {
                <button pButton severity="secondary" [text]="true" type="button" [disabled]="!hasNode(section.id)" (click)="reveal(section.id)">{{ section.label }}</button>
            }
        </nav>
        <div class="drawing-arrange-selection">
            <button pButton severity="secondary" [text]="true" type="button" (click)="selectNotes()" [disabled]="!notes().length" aria-label="Select notes" title="Select notes">
                <svg class="drawing-arrange-select-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M8 3H3v5 M16 3h5v5 M3 16v5h5 M21 16v5h-5 M8 8h8v8H8Z" />
                </svg>
                <span class="drawing-arrange-select-label">Select notes</span>
            </button>
            <span class="drawing-arrange-count" aria-live="polite">{{ root().interaction().selectedIds.length }} selected</span>
        </div>
        <div class="drawing-arrange-actions" role="group" aria-label="Arrange selection">
            @for (command of commands; track command.id) {
                <button pButton severity="secondary" [text]="true" type="button" [pDiagramCommand]="command.id" [attr.aria-label]="command.label" [title]="command.label">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path [attr.d]="command.path" /></svg>
                </button>
            }
            <span class="drawing-arrange-divider" aria-hidden="true"></span>
            @if (canUngroup()) {
                <button pButton severity="secondary" [text]="true" type="button" (click)="ungroup()">Ungroup</button>
            } @else {
                <button pButton severity="secondary" [text]="true" type="button" [disabled]="!canGroup()" (click)="group()">Group</button>
            }
        </div>
        @if (feedback()) {
            <span class="drawing-arrange-feedback" role="status">{{ feedback() }}</span>
        }
    `,
    styles: `
        :host {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 8px 16px;
            padding: 6px 16px;
            border-bottom: 1px solid var(--p-content-border-color);
        }
        nav,
        .drawing-arrange-selection,
        .drawing-arrange-actions {
            display: flex;
            align-items: center;
            gap: 4px;
        }
        nav {
            flex-wrap: wrap;
        }
        .drawing-arrange-selection {
            margin-inline-start: auto;
        }
        .drawing-arrange-count,
        .drawing-arrange-feedback {
            color: var(--p-text-muted-color);
            font-size: 11px;
            font-variant-numeric: tabular-nums;
        }
        .drawing-arrange-actions {
            border-inline-start: 1px solid var(--p-content-border-color);
            padding-inline-start: 12px;
        }
        .drawing-arrange-divider {
            height: 20px;
            border-inline-start: 1px solid var(--p-content-border-color);
            margin-inline: 4px;
        }
        .drawing-arrange-select-icon {
            display: none;
        }
        .drawing-arrange-select-label {
            white-space: nowrap;
        }
        svg {
            width: 20px;
            height: 20px;
        }
        .drawing-arrange-feedback {
            flex-basis: 100%;
        }
        @media (max-width: 800px) {
            :host {
                gap: 4px 12px;
                padding: 6px 8px;
            }
            nav {
                flex: 1;
            }
            .drawing-arrange-selection {
                margin-inline-start: 0;
            }
            .drawing-arrange-count {
                display: none;
            }
            .drawing-arrange-actions {
                border: 0;
                padding: 0;
            }
        }
        @media (max-width: 600px) {
            nav {
                flex-wrap: nowrap;
            }
            .drawing-arrange-select-label {
                display: none;
            }
            .drawing-arrange-select-icon {
                display: block;
            }
            .drawing-arrange-actions {
                width: 100%;
                flex-wrap: wrap;
            }
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush
})
export class DrawingBoardArrange {
    readonly root = input.required<DiagramRoot>();
    readonly nodes = input.required<readonly DiagramReadonly<DiagramNodeRecord>[]>();
    readonly sections = input<readonly { id: string; label: string }[]>([]);
    readonly feedback = signal('');
    readonly commands = [
        { id: 'align-y', label: 'Align row', path: 'M2 12h20 M5 5h5v14H5Z M14 8h5v8h-5Z' },
        { id: 'align-x', label: 'Align column', path: 'M12 2v20 M5 5h14v5H5Z M8 14h8v5H8Z' },
        { id: 'distribute-x', label: 'Space evenly', path: 'M3 3v18 M21 3v18 M9 6h6v12H9Z M3 12h6 M15 12h6' },
        { id: 'front', label: 'To front', path: 'M4 4h11v11H4Z M15 9h5v11H9v-5' },
        { id: 'back', label: 'To back', path: 'M9 9h11v11H9Z M9 15H4V4h11v5' }
    ];
    readonly notes = computed(() =>
        this.nodes()
            .filter((node) => node.type === 'note')
            .map((node) => node.id)
    );
    readonly groupCommand = computed<DiagramStructureCommand>(() => {
        this.nodes();
        const ids = this.root().interaction().selectedIds;
        const boxes =
            this.root()
                .scene()
                ?.nodes.filter((node) => ids.includes(node.id))
                .map((node) => node.worldBounds) ?? [];
        const x = boxes.length ? Math.min(...boxes.map((box) => box.x)) - 18 : 0;
        const y = boxes.length ? Math.min(...boxes.map((box) => box.y)) - 18 : 0;
        const width = boxes.length ? Math.max(...boxes.map((box) => box.x + box.width)) - x + 18 : 1;
        const height = boxes.length ? Math.max(...boxes.map((box) => box.y + box.height)) - y + 18 : 1;
        let sequence = 1;
        while (
            this.root()
                .store()
                .getEntity('board-group-' + sequence)
        )
            sequence++;
        return {
            kind: 'group',
            ids,
            group: {
                id: 'board-group-' + sequence,
                type: 'board-group',
                pageId: 'page',
                layerId: 'shapes',
                bounds: { x, y, width, height },
                rotation: 0,
                ports: [],
                labels: [],
                container: { sizing: 'children', padding: 18 },
                data: { title: 'Grouped ideas' }
            }
        };
    });
    readonly canGroup = computed(() => this.root().interaction().selectedIds.length > 1 && this.root().session().structure.availability(this.groupCommand()).available);
    readonly ungroupCommand = computed<DiagramStructureCommand>(() => ({ kind: 'ungroup', id: this.root().interaction().selectedIds[0] ?? '' }));
    readonly canUngroup = computed(() => {
        this.nodes();
        return this.root().interaction().selectedIds.length === 1 && this.root().session().structure.availability(this.ungroupCommand()).available;
    });
    selectNotes(): void {
        this.root().session().select(this.notes());
        this.root().session().fit(this.notes(), 48);
        this.feedback.set('');
    }
    hasNode(id: string): boolean {
        return this.nodes().some((node) => node.id === id);
    }
    reveal(id: string): void {
        this.root().session().zoomAt(0.9);
        this.root().session().reveal(id);
    }
    group(): void {
        const command = this.groupCommand();
        const result = this.root().session().structure.execute(command);
        if (result.status === 'committed' && command.kind === 'group') this.root().session().select([command.group.id]);
        this.feedback.set(result.diagnostics[0]?.message ?? '');
    }
    ungroup(): void {
        const result = this.root().session().structure.execute(this.ungroupCommand());
        this.feedback.set(result.diagnostics[0]?.message ?? '');
    }
}
