import { Component, Directive, provideZonelessChangeDetection, signal, TemplateRef, viewChild, type Signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideOptimus } from '@openng/optimus-ui/config';
import type { GanttActions, GanttEditorContext, GanttModel, GanttTaskRef } from '@openng/optimus-ui/types/gantt';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createGanttModel } from './core/model';
import { GANTT_EDITOR_CONTEXT, GANTT_ROOT } from './gantt-context';
import { GanttDiagnostics, GanttDiagnosticsDef } from './gantt-diagnostics';
import { GanttEditor, GanttEditorDef } from './gantt-editor';
import { GanttDependencyEditorModel } from './gantt-form-dependency';
import { GanttTaskEditorModel } from './gantt-form-task';
import { GanttTaskCreateModel, GanttToolbarModel } from './gantt-form-toolbar';
import { createFakeRoot, type FakeRoot } from './gantt-resource-fixture';
import { GanttToolbar, GanttToolbarDef } from './gantt-toolbar';
import { GanttTooltipDef, GanttTooltipOutlet } from './gantt-tooltip';

const ref = (taskId: string): GanttTaskRef => ({ projectId: 'plan', taskId });

const plan = (): GanttModel => {
    const created = createGanttModel({
        id: 'parts',
        projects: [{ anchor: '2026-11-16T08:00:00Z', id: 'plan', name: 'Plan', zone: 'UTC' }],
        tasks: [
            { id: 'a', name: 'Alpha', duration: { unit: 'day', value: 1 } },
            { id: 'b', name: 'Beta', duration: { unit: 'day', value: 1 } },
            { id: 'c', name: 'Gamma', duration: { unit: 'day', value: 1 }, deadline: '2026-11-16T09:00:00Z', constraint: { kind: 'start-not-before', at: '2026-11-20T08:00:00Z' } }
        ]
    } as never);
    if (!created.ok) throw new Error(created.diagnostics.map(({ message }) => message).join('\n'));
    return created.value;
};

interface Harness {
    readonly fake: FakeRoot;
    readonly edits: GanttTaskRef[];
    readonly editor: ReturnType<typeof signal<GanttTaskRef | null>>;
}

/** A fake root over a real store, with the actions the toolbar and the editor use, and the providers a TestBed component needs. */
async function harness(): Promise<Harness> {
    const fake = await createFakeRoot({ model: plan(), projectId: 'plan', view: 'tasks' });
    const edits: GanttTaskRef[] = [];
    const editor = signal<GanttTaskRef | null>(null);
    const actions = fake.api.context.actions as GanttActions & Record<string, unknown>;
    actions.edit = (task: GanttTaskRef) => {
        edits.push(task);
        editor.set(task);
        return { diagnostics: [], ok: true, value: undefined };
    };
    actions.undo = async () => ({}) as never;
    const api = fake.api as unknown as { editor: { close(): void; open(): void; task: unknown } };
    api.editor = { close: () => editor.set(null), open: () => undefined, task: editor };
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), provideOptimus({ theme: { preset: {} } }), { provide: GANTT_ROOT, useValue: fake.api }] });
    return { edits, editor, fake };
}

afterEach(() => TestBed.resetTestingModule());

@Directive({ selector: '[toolbarModel]', exportAs: 'toolbarModel', standalone: true })
class ToolbarProbe extends GanttToolbarModel {}

@Component({ imports: [ToolbarProbe], standalone: true, template: `<div toolbarModel #m="toolbarModel"></div>` })
class ToolbarHost {
    readonly probe: Signal<ToolbarProbe> = viewChild.required<ToolbarProbe>('m');
}

const toolbar = async (): Promise<ToolbarProbe> => {
    const fixture = TestBed.createComponent(ToolbarHost);
    fixture.detectChanges();
    await fixture.whenStable();
    return fixture.componentInstance.probe();
};

const tasksOf = (fake: FakeRoot) => fake.snapshot().model.tasks.map(({ id, kind, order, parentId }) => ({ id, kind, order, parentId }));

describe('GanttToolbarModel', () => {
    it('lists the outline, clipboard and link commands, disabled without a selection', async () => {
        const { fake } = await harness();
        const model = await toolbar();
        const commands = model.commands();
        expect(commands.map(({ id }) => id)).toContain('insert-task');
        expect(commands.find(({ id }) => id === 'delete-subtree')?.disabled).toBe(true);
        expect(commands.find(({ id }) => id === 'insert-task')?.disabled).toBe(false);
        fake.selection.set([ref('a'), ref('b')]);
        expect(model.commands().find(({ id }) => id === 'link-tasks')?.disabled).toBe(false);
        expect(model.commands().find(({ id }) => id === 'delete-subtree')?.disabled).toBe(false);
    });

    it('lists only copy-cells while the root is read-only, and runs nothing else', async () => {
        const { fake } = await harness();
        const model = await toolbar();
        fake.selection.set([ref('a')]);
        fake.readOnly.set(true);
        expect(model.commands().map(({ id }) => id)).toEqual(['copy-cells']);
        expect(await model.run('delete-subtree')).toBeNull();
        expect(tasksOf(fake)).toHaveLength(3);
    });

    it('indents a task under its previous sibling, which becomes a summary, and outdents it back after its parent', async () => {
        const { fake } = await harness();
        const model = await toolbar();
        fake.selection.set([ref('b')]);
        const indented = await model.run('indent');
        expect(indented?.status).toBe('committed');
        expect(tasksOf(fake).find(({ id }) => id === 'a')?.kind).toBe('summary');
        expect(tasksOf(fake).find(({ id }) => id === 'b')?.parentId).toBe('a');
        const outdented = await model.run('outdent');
        expect(outdented?.status).toBe('committed');
        const b = tasksOf(fake).find(({ id }) => id === 'b');
        expect(b?.parentId).toBeNull();
        expect(b!.order).toBeGreaterThan(tasksOf(fake).find(({ id }) => id === 'a')!.order);
    });

    it('inserts a task above the first selected row, selects it and opens the editor', async () => {
        const { fake, edits } = await harness();
        const model = await toolbar();
        fake.selection.set([ref('b')]);
        const result = await model.run('insert-task');
        expect(result?.status).toBe('committed');
        const tasks = tasksOf(fake);
        const inserted = tasks.find(({ id }) => !['a', 'b', 'c'].includes(id))!;
        const beta = tasks.find(({ id }) => id === 'b')!;
        expect(inserted.order).toBeLessThan(beta.order);
        expect(fake.selection()).toEqual([ref(inserted.id)]);
        expect(edits).toEqual([ref(inserted.id)]);
    });

    it('adds a summary around the selection and needs a name', async () => {
        const { fake } = await harness();
        const model = await toolbar();
        fake.selection.set([ref('a'), ref('b')]);
        expect(await model.run('add-summary')).toBeNull();
        const result = await model.run('add-summary', { summaryName: 'Phase one' });
        expect(result?.status).toBe('committed');
        const tasks = tasksOf(fake);
        const summary = tasks.find(({ kind }) => kind === 'summary')!;
        expect(summary.id).toBe('phase-one');
        expect(tasks.filter(({ parentId }) => parentId === 'phase-one').map(({ id }) => id)).toEqual(['a', 'b']);
    });

    it('deletes the subtree of the selection with its links', async () => {
        const { fake } = await harness();
        const model = await toolbar();
        fake.selection.set([ref('a')]);
        await model.run('indent');
        fake.selection.set([ref('b')]);
        await model.run('indent');
        fake.selection.set([ref('a')]);
        const result = await model.run('delete-subtree');
        expect(result?.status).toBe('committed');
        expect(tasksOf(fake).map(({ id }) => id)).toEqual(['c']);
        expect(fake.selection()).toEqual([]);
    });

    it('sets the physical completion of the selection, and refuses a bad percentage', async () => {
        const { fake } = await harness();
        const model = await toolbar();
        fake.selection.set([ref('a'), ref('b')]);
        model.set('progress', 'abc');
        expect(await model.bulkProgress()).toBeNull();
        expect(model.messages().length).toBe(1);
        model.set('progress', '40');
        const result = await model.bulkProgress();
        expect(result?.status).toBe('committed');
        const physical = fake
            .snapshot()
            .model.tasks.filter(({ id }) => id === 'a' || id === 'b')
            .map((task) => task.completion?.physical);
        expect(physical).toEqual(['0.4', '0.4']);
    });

    it('captures a baseline under an id taken from its name', async () => {
        const { fake } = await harness();
        const model = await toolbar();
        const result = await model.captureBaseline('First Cut');
        expect(result?.status).toBe('committed');
        expect(fake.snapshot().model.baselines.map(({ id, name }) => ({ id, name }))).toEqual([{ id: 'first-cut', name: 'First Cut' }]);
        expect(model.baselineOptions()).toEqual([{ id: 'first-cut', name: 'First Cut' }]);
    });

    it('moves the selected task under another parent', async () => {
        const { fake } = await harness();
        const model = await toolbar();
        fake.selection.set([ref('b')]);
        await model.run('indent');
        fake.selection.set([ref('c')]);
        expect(model.parentOptions().map(({ id }) => id)).toEqual(['a']);
        const result = await model.moveTo('a');
        expect(result?.status).toBe('committed');
        expect(tasksOf(fake).find(({ id }) => id === 'c')?.parentId).toBe('a');
    });

    it('reports a denied clipboard write and shows no copied status', async () => {
        const { fake } = await harness();
        const model = await toolbar();
        fake.selection.set([ref('a')]);
        vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) } });
        await model.run('copy-cells');
        vi.unstubAllGlobals();
        expect(model.copyStatus()).toBe('');
        expect(model.issues()[0]?.code).toBe('clipboard-denied');
    });

    it('shows copied after a successful write', async () => {
        const { fake } = await harness();
        const model = await toolbar();
        fake.selection.set([ref('a')]);
        const writeText = vi.fn().mockResolvedValue(undefined);
        vi.stubGlobal('navigator', { clipboard: { writeText } });
        await model.run('copy-cells');
        vi.unstubAllGlobals();
        expect(writeText).toHaveBeenCalledTimes(1);
        expect(model.copyStatus()).toBe('copied');
    });

    it('reschedules the selection after a date, and flags an invalid date', async () => {
        const { fake } = await harness();
        const model = await toolbar();
        fake.selection.set([ref('a')]);
        expect(model.rescheduleAfter()).not.toBe('');
        model.set('rescheduleAfter', 'not a date');
        expect(await model.reschedule()).toBeNull();
        expect(model.issues().length).toBe(1);
    });
});

@Directive({ selector: '[createModel]', exportAs: 'createModel', standalone: true, providers: [GanttTaskCreateModel] })
class CreateProbe {}

describe('GanttTaskCreateModel', () => {
    async function create() {
        const h = await harness();
        TestBed.configureTestingModule({ providers: [GanttTaskCreateModel] });
        return { ...h, model: TestBed.inject(GanttTaskCreateModel) };
    }

    it('opens with the defaults, saves a named task at the end of the root and closes', async () => {
        void CreateProbe;
        const { fake, model } = await create();
        const button = document.createElement('button');
        document.body.append(button);
        expect(model.available()).toBe(true);
        expect(model.open(button)).toBe(true);
        expect(model.open(button)).toBe(false);
        expect(model.visible()).toBe(true);
        expect(model.canSave()).toBe(false);
        model.update('name', '  Delta ');
        model.update('duration', '2');
        expect(model.canSave()).toBe(true);
        const result = await model.save();
        expect(result?.status).toBe('committed');
        const added = fake.snapshot().model.tasks.find(({ name }) => name === 'Delta')!;
        expect(added.order).toBe(3);
        expect(added.parentId).toBeNull();
        expect(model.visible()).toBe(false);
        expect(fake.selection()).toEqual([ref(added.id)]);
        button.remove();
    });

    it('keeps the dialog open with a message when the duration is invalid, and dismiss closes it', async () => {
        const { model } = await create();
        const button = document.createElement('button');
        model.open(button);
        model.update('name', 'Epsilon');
        model.update('duration', 'many');
        expect(await model.save()).toBeNull();
        expect(model.visible()).toBe(true);
        expect(model.messages().length).toBe(1);
        model.escape(new KeyboardEvent('keydown', { key: 'Escape' }));
        expect(model.visible()).toBe(false);
    });

    it('is unavailable in a read-only root', async () => {
        const { fake, model } = await create();
        fake.readOnly.set(true);
        expect(model.available()).toBe(false);
        expect(model.open(document.createElement('button'))).toBe(false);
    });
});

@Component({
    imports: [GanttDiagnostics, GanttDiagnosticsDef],
    standalone: true,
    template: `
        @if (custom()) {
            <p-gantt-diagnostics severity="warning"
                ><ng-template pGanttDiagnosticsDef let-panel="context"
                    ><span class="custom">{{ panel.diagnostics.length }}</span></ng-template
                ></p-gantt-diagnostics
            >
        } @else {
            <p-gantt-diagnostics [severity]="severity()" />
        }
    `
})
class DiagnosticsHost {
    readonly custom = signal(false);
    readonly severity = signal<'info' | 'warning' | 'error' | 'fatal'>('warning');
}

describe('GanttDiagnostics', () => {
    it('lists the diagnostics of the plan as an accessible region, filtered by severity', async () => {
        await harness();
        const fixture = TestBed.createComponent(DiagnosticsHost);
        fixture.detectChanges();
        await fixture.whenStable();
        const host = fixture.nativeElement.querySelector('p-gantt-diagnostics') as HTMLElement;
        expect(host.getAttribute('role')).toBe('region');
        expect(host.getAttribute('aria-label')).toBe('Plan diagnostics');
        expect(host.getAttribute('tabindex')).toBe('0');
        expect(host.classList.contains('p-gantt-diagnostics')).toBe(true);
        expect(host.querySelector('[role=status]')).not.toBeNull();
        const deadline = Array.from(host.querySelectorAll('li')).find((item) => /soft target/i.test(item.textContent ?? ''));
        expect(deadline?.getAttribute('data-severity')).toBe('warning');
        fixture.componentInstance.severity.set('fatal');
        fixture.detectChanges();
        expect(host.querySelectorAll('li').length).toBe(0);
    });

    it('stamps its definition with the diagnostics, in place of the list', async () => {
        await harness();
        const fixture = TestBed.createComponent(DiagnosticsHost);
        fixture.componentInstance.custom.set(true);
        fixture.detectChanges();
        await fixture.whenStable();
        const custom = fixture.nativeElement.querySelector('.custom') as HTMLElement;
        expect(Number(custom.textContent)).toBeGreaterThan(0);
        expect(fixture.nativeElement.querySelector('.p-gantt-diagnostic-list')).toBeNull();
    });
});

@Component({
    imports: [GanttEditor, GanttEditorDef],
    standalone: true,
    template: `
        <p-gantt-editor #editor [task]="explicit()">
            @if (custom()) {
                <ng-container *pGanttEditorDef="'name'; let ctx"><input class="custom-name" [value]="ctx.draft.name" (input)="ctx.setName($any($event.target).value)" /><button class="save" (click)="ctx.submit()">save</button></ng-container>
            }
        </p-gantt-editor>
    `
})
class EditorHost {
    readonly custom = signal(false);
    readonly explicit = signal<GanttTaskRef | null>(null);
    readonly part: Signal<GanttEditor> = viewChild.required<GanttEditor>('editor');
}

describe('GanttEditor', () => {
    it('is empty until a task is open, then shows the native form and saves the renamed task', async () => {
        const { editor, fake } = await harness();
        const fixture = TestBed.createComponent(EditorHost);
        fixture.detectChanges();
        const host = fixture.nativeElement.querySelector('p-gantt-editor') as HTMLElement;
        expect(host.classList.contains('p-gantt-editor')).toBe(true);
        expect(host.children.length).toBe(0);
        editor.set(ref('a'));
        fixture.detectChanges();
        await fixture.whenStable();
        const input = host.querySelector('input[data-gantt-editor-name]') as HTMLInputElement;
        expect(host.querySelector('section .p-gantt-native-form')).not.toBeNull();
        expect(input.value).toBe('Alpha');
        input.value = 'Renamed';
        input.dispatchEvent(new Event('input'));
        host.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
        await vi.waitFor(() => expect(fake.snapshot().model.tasks.find(({ id }) => id === 'a')?.name).toBe('Renamed'));
        await vi.waitFor(() => expect(editor()).toBeNull());
    });

    it('stamps the exact definition with the draft and the task, and cancels without saving', async () => {
        const { editor, fake } = await harness();
        const fixture = TestBed.createComponent(EditorHost);
        fixture.componentInstance.custom.set(true);
        fixture.detectChanges();
        editor.set(ref('b'));
        fixture.detectChanges();
        await fixture.whenStable();
        const input = fixture.nativeElement.querySelector('.custom-name') as HTMLInputElement;
        expect(input.value).toBe('Beta');
        expect(fixture.nativeElement.querySelector('.p-gantt-native-form')).toBeNull();
        expect(fixture.componentInstance.part().focus().ok).toBe(true);
        expect(fake.snapshot().model.tasks.find(({ id }) => id === 'b')?.name).toBe('Beta');
    });

    it('follows the explicit task input over the session', async () => {
        await harness();
        const fixture = TestBed.createComponent(EditorHost);
        fixture.componentInstance.explicit.set(ref('c'));
        fixture.detectChanges();
        await fixture.whenStable();
        expect((fixture.nativeElement.querySelector('input[data-gantt-editor-name]') as HTMLInputElement).value).toBe('Gamma');
    });
});

@Component({
    imports: [GanttToolbar, GanttToolbarDef],
    standalone: true,
    template: `
        @if (custom()) {
            <p-gantt-toolbar label="Custom"
                ><ng-template pGanttToolbarDef let-gantt
                    ><span class="tpl">{{ gantt.snapshot.model.tasks.length }}</span></ng-template
                ></p-gantt-toolbar
            >
        } @else {
            <p-gantt-toolbar><button id="one">one</button><button id="two">two</button><button id="three" disabled>three</button></p-gantt-toolbar>
        }
    `
})
class ToolbarPartHost {
    readonly custom = signal(false);
}

describe('GanttToolbar', () => {
    it('is a labelled toolbar whose arrow keys move between its enabled controls', async () => {
        await harness();
        const fixture = TestBed.createComponent(ToolbarPartHost);
        fixture.detectChanges();
        await fixture.whenStable();
        const host = fixture.nativeElement.querySelector('p-gantt-toolbar') as HTMLElement;
        expect(host.getAttribute('role')).toBe('toolbar');
        expect(host.getAttribute('aria-label')).toBe('Tasks');
        expect(host.classList.contains('p-gantt-toolbar')).toBe(true);
        const one = host.querySelector('#one') as HTMLButtonElement;
        const two = host.querySelector('#two') as HTMLButtonElement;
        one.focus();
        one.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'ArrowRight' }));
        expect(document.activeElement).toBe(two);
        two.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'ArrowRight' }));
        expect(document.activeElement).toBe(one);
        one.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'End' }));
        expect(document.activeElement).toBe(two);
    });

    it('stamps its definition with the root payload and takes an explicit label', async () => {
        await harness();
        const fixture = TestBed.createComponent(ToolbarPartHost);
        fixture.componentInstance.custom.set(true);
        fixture.detectChanges();
        await fixture.whenStable();
        const host = fixture.nativeElement.querySelector('p-gantt-toolbar') as HTMLElement;
        expect(host.getAttribute('aria-label')).toBe('Custom');
        expect(host.querySelector('.tpl')?.textContent).toBe('3');
    });
});

@Component({
    imports: [GanttTooltipDef, GanttTooltipOutlet],
    standalone: true,
    template: `
        <ng-template pGanttTooltipDef="task" let-tip
            ><b class="tip">{{ tip.task.name }}|{{ tip.text }}</b></ng-template
        >
        <gantt-tooltip-outlet #outlet [task]="ref()" text="label" />
    `
})
class TooltipHost {
    readonly ref = signal<GanttTaskRef>({ projectId: 'plan', taskId: 'a' });
    readonly outlet: Signal<GanttTooltipOutlet> = viewChild.required<GanttTooltipOutlet>('outlet');
}

describe('GanttTooltipDef', () => {
    it('stamps the definition of the task kind with the task and the built-in label', async () => {
        await harness();
        const fixture = TestBed.createComponent(TooltipHost);
        fixture.detectChanges();
        await fixture.whenStable();
        expect(fixture.nativeElement.querySelector('.tip')?.textContent).toBe('Alpha|label');
        expect(fixture.componentInstance.outlet().matches()).toBe(true);
    });
});

@Directive({ selector: '[taskModel]', exportAs: 'taskModel', standalone: true })
class TaskProbe extends GanttTaskEditorModel {}

@Component({ imports: [TaskProbe], standalone: true, template: `<div taskModel #m="taskModel"></div>` })
class TaskHost {
    readonly probe: Signal<TaskProbe> = viewChild.required<TaskProbe>('m');
}

@Directive({ selector: '[dependencyModel]', exportAs: 'dependencyModel', standalone: true })
class DependencyProbe extends GanttDependencyEditorModel {}

@Component({ imports: [DependencyProbe], standalone: true, template: `<div dependencyModel #m="dependencyModel"></div>` })
class DependencyHost {
    readonly probe: Signal<DependencyProbe> = viewChild.required<DependencyProbe>('m');
}

function editorContext(fake: FakeRoot, taskId: string, cancel = vi.fn()): GanttEditorContext {
    const task = signal(fake.snapshot().model.tasks.find(({ id }) => id === taskId)!);
    return { cancel, task } as unknown as GanttEditorContext;
}

describe('GanttTaskEditorModel and GanttDependencyEditorModel against the parts', () => {
    it('saves a renamed task with a changed start through the editor context and closes the session', async () => {
        const { editor, fake } = await harness();
        editor.set(ref('a'));
        TestBed.configureTestingModule({ providers: [{ provide: GANTT_EDITOR_CONTEXT, useValue: editorContext(fake, 'a') }] });
        const fixture = TestBed.createComponent(TaskHost);
        fixture.detectChanges();
        await fixture.whenStable();
        const model = fixture.componentInstance.probe();
        expect(model.draft().name).toBe('Alpha');
        model.set('name', 'Alpha 2');
        const result = await model.save();
        expect(result?.status).toBe('committed');
        expect(fake.snapshot().model.tasks.find(({ id }) => id === 'a')?.name).toBe('Alpha 2');
        expect(editor()).toBeNull();
    });

    it('creates and removes a dependency of the edited task immediately', async () => {
        const { fake } = await harness();
        (fake.api.context.actions as unknown as Record<string, unknown>)['createDependency'] = (record: unknown) =>
            fake.store.transact({ base: fake.store.getVersionContext(), commands: [{ collection: 'dependencies', kind: 'put', record }], id: 'dep', origin: { kind: 'user' } } as never);
        TestBed.configureTestingModule({ providers: [{ provide: GANTT_EDITOR_CONTEXT, useValue: editorContext(fake, 'b') }] });
        const fixture = TestBed.createComponent(DependencyHost);
        fixture.detectChanges();
        await fixture.whenStable();
        const model = fixture.componentInstance.probe();
        expect(model.tasks().map(({ id }) => id)).toEqual(['a', 'c']);
        model.setAdding(true);
        model.set('predecessor', 'a');
        const created = await model.create(new MouseEvent('click'));
        expect(created?.status).toBe('committed');
        expect(model.links().map((link) => [link.direction, link.other.taskId])).toEqual([['predecessor', 'a']]);
        expect(model.adding()).toBe(false);
        const removed = await model.remove(model.links()[0]!.dependency);
        expect(removed?.status).toBe('committed');
        expect(model.links()).toEqual([]);
    });
});

void TemplateRef;
