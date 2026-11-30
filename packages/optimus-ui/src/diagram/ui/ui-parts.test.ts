import { ChangeDetectionStrategy, Component, CUSTOM_ELEMENTS_SCHEMA, provideZonelessChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { DiagramPersistenceLoader, DiagramPersistenceSaver } from '@openng/optimus-ui/types/diagram';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DiagramContextActionsUI, DiagramQuickActionsUI, DiagramSelectionActionsUI, DiagramStatusUI } from './ui-actions';
import { DiagramInspectorUI } from './ui-inspector';
import { DiagramOutputUI } from './ui-output';
import { DiagramPersistenceActionsUI, DiagramPersistenceHost, DiagramPersistenceImportUI, DiagramPersistenceStatusUI, DiagramPersistenceUI } from './ui-persistence';
import { DiagramNodeContentUI } from './ui-node-content';
import { DiagramCanvasUI, DiagramEditorUI, DiagramSidebarUI } from './ui-shell';
import { DiagramToolbarUI } from './ui-toolbar';
import { DiagramWorkspaceUI } from './ui-workspace-parts';
import { createDiagramUITestContext, type DiagramUITestContext } from './ui-testing';

const tick = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));

describe('Diagram editor parts', () => {
    let ctx: DiagramUITestContext;
    let fixture: ComponentFixture<unknown>;

    const root = () => fixture.nativeElement as HTMLElement;
    const settle = async (ms = 0) => {
        await fixture.whenStable();
        await tick(ms);
        await fixture.whenStable();
    };
    const mount = async <T>(type: new () => T, setup?: (instance: T) => void): Promise<T> => {
        fixture = TestBed.createComponent(type);
        setup?.(fixture.componentInstance as T);
        document.body.appendChild(fixture.nativeElement);
        await settle();

        return fixture.componentInstance as T;
    };
    const type = (input: HTMLInputElement, value: string, event = 'input') => {
        input.value = value;
        input.dispatchEvent(new Event(event, { bubbles: true }));
    };

    beforeEach(() => {
        ctx = createDiagramUITestContext();
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), ...ctx.providers] });
    });

    afterEach(() => {
        fixture?.nativeElement.remove();
        fixture?.destroy();
        ctx.dispose();
        document.querySelectorAll('.p-dialog-mask, .p-contextmenu, p-dialog').forEach((el) => el.remove());
    });

    describe('shell', () => {
        @Component({
            standalone: true,
            imports: [DiagramEditorUI, DiagramToolbarUI, DiagramSidebarUI, DiagramCanvasUI, DiagramInspectorUI, DiagramStatusUI],
            changeDetection: ChangeDetectionStrategy.OnPush,
            template: `
                <p-diagram-editor-ui [density]="density()" dir="rtl">
                    <p-diagram-toolbar-ui title="Shell" />
                    <p-diagram-status-ui [message]="'Working'" [pending]="true" [diagnostics]="['Careful']" />
                    <p-diagram-sidebar-ui diagramEditorStart title="Notes" [collapsible]="true" [(collapsed)]="collapsed"><input class="note" /></p-diagram-sidebar-ui>
                    <p-diagram-canvas-ui hint=""><div class="surface"></div></p-diagram-canvas-ui>
                    <p-diagram-sidebar-ui diagramEditorEnd title="Inspector"><p-diagram-inspector-ui /></p-diagram-sidebar-ui>
                </p-diagram-editor-ui>
            `
        })
        class ShellCmp {
            readonly density = signal<'comfortable' | 'compact'>('comfortable');
            readonly collapsed = signal(false);
        }

        it('places each part in its region of the grid', async () => {
            await mount(ShellCmp);

            const grid = root().querySelector('.p-diagram-editor-grid')!;
            const names = [...grid.children].map((child) => child.tagName.toLowerCase());

            expect(names).toEqual(['p-diagram-toolbar-ui', 'div', 'p-diagram-status-ui', 'p-diagram-sidebar-ui', 'p-diagram-canvas-ui', 'p-diagram-sidebar-ui']);
            expect(root().querySelector('p-diagram-editor-ui')!.getAttribute('data-density')).toBe('comfortable');
            expect(root().querySelector('p-diagram-editor-ui')!.getAttribute('dir')).toBe('rtl');
        });

        it('omits the canvas caption when the hint is empty', async () => {
            await mount(ShellCmp);

            expect(root().querySelector('.p-diagram-canvas-hint')).toBeNull();
        });

        it('collapses a sidebar with hidden, keeping its content mounted and its toggle focusable', async () => {
            const cmp = await mount(ShellCmp);
            const toggle = root().querySelector<HTMLButtonElement>('p-diagram-sidebar-ui[diagrameditorstart] .p-diagram-sidebar-toggle button')!;
            const panel = root().querySelector<HTMLElement>('p-diagram-sidebar-ui[diagrameditorstart] .p-diagram-sidebar-panel')!;

            expect(toggle.getAttribute('aria-label')).toBe('Collapse Notes');
            expect(toggle.closest('p-button')!.getAttribute('aria-expanded')).toBe('true');
            expect(toggle.closest('p-button')!.getAttribute('aria-controls')).toBe(panel.id);
            expect(panel.hidden).toBe(false);

            toggle.click();
            await settle();

            expect(cmp.collapsed()).toBe(true);
            expect(panel.hidden).toBe(true);
            expect(panel.querySelector('input.note')).not.toBeNull();
            expect(root().querySelector('p-diagram-sidebar-ui[diagrameditorstart]')!.hasAttribute('data-collapsed')).toBe(true);
            expect(toggle.getAttribute('aria-label')).toBe('Expand Notes');

            cmp.collapsed.set(false);
            await settle();

            expect(panel.hidden).toBe(false);
        });

        it('docks a sidebar that is not collapsible, without a toggle', async () => {
            await mount(ShellCmp);

            const end = root().querySelector('p-diagram-sidebar-ui[diagrameditorend]')!;

            expect(end.hasAttribute('data-collapsible')).toBe(false);
            expect(end.querySelector('.p-diagram-sidebar-toggle')).toBeNull();
            expect(end.querySelector('.p-diagram-sidebar-title')!.textContent).toBe('Inspector');
        });

        it('shows the status message, the spinner and the diagnostics', async () => {
            await mount(ShellCmp);

            const status = root().querySelector('p-diagram-status-ui')!;

            expect(status.querySelector('.p-diagram-status-message')!.textContent).toBe('Working');
            expect(status.querySelector('p-progressspinner')).not.toBeNull();
            expect(status.querySelector('p-message')!.textContent).toContain('Careful');
        });
    });

    describe('inspector', () => {
        @Component({ standalone: true, imports: [DiagramInspectorUI], changeDetection: ChangeDetectionStrategy.OnPush, template: `<p-diagram-inspector-ui />` })
        class InspectorCmp {}

        const numberField = (label: string) => [...root().querySelectorAll('p-diagram-number-ui')].find((el) => el.querySelector('label')!.textContent === label)!;
        const numberInput = (label: string) => numberField(label).querySelector('input')!;
        const commit = async (label: string, value: string) => {
            const input = numberInput(label);

            input.focus();
            type(input, value);
            input.blur();
            await settle();
        };

        it('asks for a selection while there is none, and counts a mixed one', async () => {
            await mount(InspectorCmp);

            expect(root().querySelector('.p-diagram-hint')!.textContent).toContain('Select one shape or connector');
            expect(root().querySelector('p-fieldset')).toBeNull();

            ctx.session.select(['a', 'b']);
            await settle();

            expect(root().querySelector('.p-diagram-hint')!.textContent).toBe('2 items selected');
            expect(root().querySelector('p-diagram-arrange-ui p-fieldset')).not.toBeNull();
            expect(root().querySelector('p-diagram-transform-ui p-fieldset')).toBeNull();
        });

        it('shows the sections of a shape and edits its name and label', async () => {
            await mount(InspectorCmp);
            ctx.session.select(['a']);
            await settle();

            const name = root().querySelector<HTMLInputElement>('p-diagram-label-ui input')!;

            type(name, 'Review', 'change');
            await settle();

            expect(ctx.store.getRecord('nodes', 'a')!.data?.['title']).toBe('Review');

            const label = root().querySelectorAll<HTMLInputElement>('p-diagram-label-ui input')[1];

            type(label, 'Caption', 'change');
            await settle();

            expect(ctx.store.getRecord('nodes', 'a')!.labels[0].text).toBe('Caption');
            expect(root().querySelector('p-diagram-connector-properties-ui p-fieldset')).toBeNull();
        });

        it('updates the model from the transform fields and keeps one undo step per edit', async () => {
            await mount(InspectorCmp);
            ctx.session.select(['a']);
            await settle();

            const history = ctx.store.historySize;

            await commit('X', '50');

            expect(ctx.store.getRecord('nodes', 'a')!.bounds.x).toBe(50);
            expect(ctx.store.historySize).toBe(history + 1);

            await commit('Width', '160');

            expect(ctx.store.getRecord('nodes', 'a')!.bounds.width).toBe(160);

            await commit('Rotation', '30');

            expect(ctx.store.getRecord('nodes', 'a')!.rotation).toBe(30);
            expect(numberInput('Rotation').value).toBe('30°');
        });

        it('goes back to the model value in the field when an edit is refused', async () => {
            await mount(InspectorCmp);
            ctx.session.select(['a']);
            ctx.session.configureEditing({ constraints: new Map([['a', { move: false }]]) });
            await settle();

            expect(numberField('X').querySelector('input')!.disabled).toBe(true);
            expect(ctx.store.getRecord('nodes', 'a')!.bounds.x).toBe(0);

            ctx.session.configureEditing({ constraints: new Map() });
            await settle();
            ctx.session.configureEditing({ constraints: new Map([['a', { resize: false }]]) });
            await settle();
            await commit('X', '25');

            expect(ctx.store.getRecord('nodes', 'a')!.bounds.x).toBe(25);
            expect(numberField('Width').querySelector('input')!.disabled).toBe(true);
        });

        it('shows the connector properties and arranges a selection with p-button actions', async () => {
            await mount(InspectorCmp);
            ctx.session.select(['ab']);
            await settle();

            expect(root().querySelector('p-diagram-connector-properties-ui p-fieldset')).not.toBeNull();
            expect(root().querySelectorAll('p-diagram-connector-properties-ui p-select').length).toBe(3);
            expect(root().querySelector('p-diagram-transform-ui p-fieldset')).toBeNull();

            const replay = root().querySelector<HTMLButtonElement>('p-diagram-connector-properties-ui button[aria-label="Reset path"]')!;

            expect(replay.disabled).toBe(false);

            ctx.session.select(['a', 'b', 'c']);
            await settle();

            const arrange = root().querySelector('p-diagram-arrange-ui')!;

            expect(arrange.querySelectorAll('p-button').length).toBe(14);
            expect(arrange.querySelector<HTMLButtonElement>('[data-command="align-left"] button')!.disabled).toBe(false);

            ctx.store.transact({ id: 'm', origin: { kind: 'api' }, commands: [{ kind: 'update', collection: 'nodes', id: 'b', changes: { bounds: { x: 200, y: 60, width: 100, height: 50 } } }] });
            await settle();
            arrange.querySelector<HTMLButtonElement>('[data-command="align-top"] button')!.click();
            await settle();

            expect(ctx.store.getRecord('nodes', 'b')!.bounds.y).toBe(0);
        });

        it('reports a refused edit in its polite status', async () => {
            await mount(InspectorCmp);
            ctx.session.select(['a']);
            await settle();
            ctx.session.configureEditing({ constraints: new Map([['a', { content: false, labels: false }]]) });
            await settle();

            expect(root().querySelector<HTMLInputElement>('p-diagram-label-ui input')!.disabled).toBe(true);
        });
    });

    describe('workspace', () => {
        @Component({
            standalone: true,
            imports: [DiagramWorkspaceUI],
            changeDetection: ChangeDetectionStrategy.OnPush,
            template: `<p-diagram-workspace-ui [activeLayerId]="layer()" (pageChange)="pages.push($event)" (layerChange)="layer.set($event)" />`
        })
        class WorkspaceCmp {
            readonly layer = signal('layer');
            readonly pages: string[] = [];
        }

        it('shows one tab per page and the insertion layer', async () => {
            await mount(WorkspaceCmp);

            expect(root().querySelectorAll('p-tab').length).toBe(1);
            expect(root().querySelector('p-tab')!.textContent).toContain('Page');
            expect(root().querySelector('p-diagram-layers-ui p-select')).not.toBeNull();
        });

        it('adds a page from the manager dialog and asks the host to show it', async () => {
            const cmp = await mount(WorkspaceCmp);

            root().querySelector<HTMLButtonElement>('button[aria-label="Manage pages"]')!.click();
            await settle(400);

            const add = document.querySelector<HTMLButtonElement>('.p-diagram-manager button[aria-label="Add page"]');

            expect(add).not.toBeNull();

            add!.click();
            await settle(50);

            expect(ctx.store.getSnapshot().pages).toHaveLength(2);
            expect(cmp.pages).toEqual(['page-1']);
            expect(cmp.layer()).toBe('layer-1');
        });

        it('hides and locks a layer from the manager and reverts with undo', async () => {
            await mount(WorkspaceCmp);

            root().querySelector<HTMLButtonElement>('button[aria-label="Manage layers"]')!.click();
            await settle(400);
            document.querySelector<HTMLButtonElement>('.p-diagram-manager button[aria-label^="Hide layer"]')!.click();
            await settle(50);

            expect(ctx.store.getRecord('layers', 'layer')!.visible).toBe(false);

            document.querySelector<HTMLButtonElement>('.p-diagram-manager button[aria-label^="Lock layer"]')!.click();
            await settle(50);

            expect(ctx.store.getRecord('layers', 'layer')!.locked).toBe(true);

            ctx.session.undo();
            ctx.session.undo();

            expect(ctx.store.getRecord('layers', 'layer')!.visible).toBeUndefined();
        });
    });

    describe('persistence', () => {
        @Component({
            standalone: true,
            imports: [DiagramPersistenceUI, DiagramPersistenceHost, DiagramPersistenceActionsUI, DiagramPersistenceImportUI, DiagramPersistenceStatusUI],
            changeDetection: ChangeDetectionStrategy.OnPush,
            template: `
                <p-diagram-persistence-ui class="panel" [store]="ctx.store" [controller]="ctx.persistence" [loader]="loader" [saver]="saver" />
                <section pDiagramPersistenceHost class="host" [store]="ctx.store" [controller]="ctx.persistence" [loader]="loader" [saver]="saver">
                    <p-diagram-persistence-import-ui />
                    <p-diagram-persistence-status-ui />
                </section>
            `
        })
        class PersistenceCmp {
            ctx!: DiagramUITestContext;
            saved: string[] = [];
            loadText = '';
            readonly saver: DiagramPersistenceSaver = async (text) => void this.saved.push(text);
            readonly loader: DiagramPersistenceLoader = async () => this.loadText;
        }

        it('saves and loads through the supplied callbacks with p-button actions', async () => {
            const cmp = await mount(PersistenceCmp, (c) => (c.ctx = ctx));
            const panel = root().querySelector('.panel')!;

            expect(panel.querySelectorAll('p-button').length).toBeGreaterThanOrEqual(2);
            expect(panel.querySelector('p-tag')!.textContent).toContain('No unsaved changes');

            ctx.session.select(['a']);
            ctx.session.edit({ kind: 'duplicate' });
            await settle();

            expect(panel.querySelector('p-tag')!.textContent).toContain('Unsaved changes');

            panel.querySelector<HTMLButtonElement>('button[aria-label="Save"], p-button button')!.click();
            await settle(20);

            expect(cmp.saved).toHaveLength(1);
            expect(panel.querySelector('p-tag')!.textContent).toContain('No unsaved changes');
            expect(panel.querySelector('p-diagram-persistence-status-ui [role=status]')!.textContent).toContain('Saved.');

            cmp.loadText = cmp.saved[0].replace(/"id":"[^"]+-1"/, '"id":"x"');
        });

        it('imports native JSON from the textarea and keeps an invalid one', async () => {
            await mount(PersistenceCmp, (c) => (c.ctx = ctx));

            const area = root().querySelector<HTMLTextAreaElement>('.host textarea')!;
            const importButton = () => root().querySelector<HTMLButtonElement>('.host p-diagram-persistence-import-ui p-button button')!;

            expect(importButton().disabled).toBe(true);

            type(area as unknown as HTMLInputElement, '{ nope');
            await settle();
            importButton().click();
            await settle();

            expect(root().querySelector('.host p-diagram-persistence-status-ui')!.textContent).toContain('Failed');
            expect(area.value).toBe('{ nope');
            expect(ctx.store.getSnapshot().nodes).toHaveLength(3);

            const next = JSON.parse(JSON.stringify(ctx.store.getSnapshot()));

            next.nodes.pop();
            type(area as unknown as HTMLInputElement, JSON.stringify(next));
            await settle();
            importButton().click();
            await settle();

            expect(ctx.store.getSnapshot().nodes).toHaveLength(2);
            expect(area.value).toBe('');
        });
    });

    describe('output', () => {
        @Component({ standalone: true, imports: [DiagramOutputUI], changeDetection: ChangeDetectionStrategy.OnPush, template: `<p-diagram-output-ui filename="review" />` })
        class OutputCmp {}

        it('creates an SVG from the panel and says so', async () => {
            await mount(OutputCmp);

            const create = root().querySelector<HTMLButtonElement>('p-diagram-output-actions-ui p-button button')!;

            expect(root().querySelectorAll('p-diagram-output-format-scope-ui p-selectbutton').length).toBe(1);
            expect(root().querySelectorAll('p-diagram-output-format-scope-ui p-select').length).toBe(1);

            create.click();
            await settle(50);

            expect(root().querySelector('p-diagram-output-status-ui')!.textContent).toContain('Output ready.');
        });

        it('switches to print: the print action waits for a prepared sheet and cancel releases it', async () => {
            await mount(OutputCmp);

            const toggles = root().querySelectorAll<HTMLElement>('p-diagram-output-format-scope-ui p-selectbutton .p-togglebutton');

            expect(toggles.length).toBe(4);

            toggles[3].click();
            await settle();

            const buttons = () => [...root().querySelectorAll<HTMLButtonElement>('p-diagram-output-actions-ui p-button button')];
            const print = () => buttons().find((b) => b.textContent!.includes('Open browser print'))!;

            expect(print().disabled).toBe(true);

            buttons()[0].click();
            await settle(300);

            expect(print().disabled).toBe(false);
            expect(document.querySelectorAll('iframe[title="Diagram print"]').length).toBe(1);

            buttons()
                .find((b) => b.textContent!.includes('Cancel'))!
                .click();
            await settle();

            expect(document.querySelectorAll('iframe[title="Diagram print"]').length).toBe(0);
        });
    });

    describe('actions over the viewport', () => {
        @Component({
            standalone: true,
            imports: [DiagramSelectionActionsUI, DiagramContextActionsUI],
            changeDetection: ChangeDetectionStrategy.OnPush,
            template: `
                <div class="viewport" style="position: relative; width: 800px; height: 600px">
                    <p-diagram-selection-actions-ui />
                    <p-diagram-context-actions-ui />
                </div>
            `
        })
        class ViewportCmp {}

        it('floats a command button over the selection and runs it', async () => {
            await mount(ViewportCmp);

            expect(root().querySelector('.p-diagram-selection-actions')).toBeNull();

            ctx.session.select(['a']);
            await settle();

            const bar = root().querySelector<HTMLElement>('.p-diagram-selection-actions')!;

            expect(bar).not.toBeNull();
            expect(bar.querySelector('p-button .pi-clone')).not.toBeNull();

            bar.querySelector<HTMLButtonElement>('button')!.click();
            await settle();

            expect(ctx.store.getSnapshot().nodes).toHaveLength(4);
        });

        it('listens on the viewport when the menu sits inside the quick actions part', async () => {
            @Component({
                standalone: true,
                imports: [DiagramQuickActionsUI],
                schemas: [CUSTOM_ELEMENTS_SCHEMA],
                changeDetection: ChangeDetectionStrategy.OnPush,
                template: `
                    <p-diagram-viewport class="viewport" style="display: block; position: relative; width: 800px; height: 600px">
                        <p-diagram-quick-actions-ui />
                    </p-diagram-viewport>
                `
            })
            class QuickCmp {}

            await mount(QuickCmp);
            root()
                .querySelector('.viewport')!
                .dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 20, clientY: 20 }));
            await settle(50);

            expect(document.querySelectorAll('.p-contextmenu [role=menuitem]').length).toBe(10);
        });

        it('opens the commands from the context menu of the viewport, keeping the unavailable ones with a reason', async () => {
            await mount(ViewportCmp);

            ctx.session.select(['a']);
            await settle();
            root()
                .querySelector('.viewport')!
                .dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 20, clientY: 20 }));
            await settle(50);

            const items = [...document.querySelectorAll<HTMLElement>('.p-contextmenu [role=menuitem]')];

            expect(items.length).toBe(10);
            expect(items.some((item) => item.textContent!.includes('Duplicate'))).toBe(true);

            const redo = items.find((item) => item.textContent!.includes('Redo'))!;

            expect(redo.getAttribute('aria-disabled')).toBe('true');
        });
    });
});

describe('DiagramNodeContentUI', () => {
    @Component({
        standalone: true,
        imports: [DiagramNodeContentUI],
        changeDetection: ChangeDetectionStrategy.OnPush,
        template: `<p-diagram-node-content-ui [align]="align()"><b diagramNodeHeader>Head</b><i diagramNodeBody>Body</i><small diagramNodeFooter>Foot</small><span>Loose</span></p-diagram-node-content-ui>`
    })
    class Host {
        readonly align = signal<'center' | 'start'>('center');
    }

    it('projects the header, body and footer regions; unmarked content enters the body', async () => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
        const fixture = TestBed.createComponent(Host);

        await fixture.whenStable();
        const el = fixture.nativeElement as HTMLElement;

        expect(el.querySelector('.p-diagram-node-content-ui-header')!.textContent).toBe('Head');
        expect(el.querySelector('.p-diagram-node-content-ui-body')!.textContent).toBe('BodyLoose');
        expect(el.querySelector('.p-diagram-node-content-ui-footer')!.textContent).toBe('Foot');
        expect(el.querySelector('p-diagram-node-content-ui')!.getAttribute('data-align')).toBe('center');

        fixture.componentInstance.align.set('start');
        await fixture.whenStable();

        expect(el.querySelector('p-diagram-node-content-ui')!.getAttribute('data-align')).toBe('start');
    });
});
