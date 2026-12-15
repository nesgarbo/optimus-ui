import { Component, provideZonelessChangeDetection, signal, viewChild, type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { form, FormField } from '@angular/forms/signals';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { JsonEditor, JsonEditorModule } from './jsoneditor';
import { parseDocument, renderDocument, rowsFor } from './document';

@Component({ imports: [JsonEditorModule], template: '<p-jsoneditor [(value)]="value" [readonly]="readonly()" aria-label="Conditions" />' })
class Host {
    editor = viewChild.required(JsonEditor);
    value = signal<any>({ role: 'editor', active: true, limits: [1, 2] });
    readonly = signal(false);
}
@Component({ imports: [JsonEditor, ReactiveFormsModule], template: '<p-jsoneditor [formControl]="control" />' })
class Classic {
    editor = viewChild.required(JsonEditor);
    control = new FormControl<any>({ a: 1 });
}
@Component({ imports: [JsonEditor, FormField], template: '<p-jsoneditor [formField]="fields.conditions" />' })
class Signals {
    editor = viewChild.required(JsonEditor);
    data = signal<{ conditions: object | null }>({ conditions: null });
    fields = form(this.data);
}

async function setup<T extends Host | Classic | Signals>(component: Type<T>) {
    const fixture = TestBed.createComponent(component);
    await fixture.whenStable();
    const host = fixture.componentInstance;
    const editor = host.editor();
    await vi.waitFor(() => expect(editor.ready()).toBe(true));
    await fixture.whenStable();
    return { fixture, host, editor, root: fixture.nativeElement as HTMLElement };
}

describe('JSON documents', () => {
    it('sorts keys recursively without changing large number tokens, arrays or escaped strings', () => {
        const text = '{"z":[999999999999999999,{"b":2,"a":"\\u0041"}],"__proto__":false}';
        const draft = parseDocument(text);
        expect(renderDocument(text, draft.root!, 0, true)).toBe('{"__proto__":false,"z":[999999999999999999,{"a":"\\u0041","b":2}]}');
    });
    it('rejects duplicate keys, comments, out of range numbers and trailing commas', () => {
        for (const text of ['{"a":1,"\\u0061":2}', '/*x*/1', '1e999', '[1,]', '']) expect(parseDocument(text).issue).toBeTruthy();
        expect(parseDocument('{\n"a":1,\n"a":2}').issue).toMatchObject({ line: 3, column: 1 });
    });
    it('filters nested keys with their ancestors', () => {
        const draft = parseDocument('{"a":[1,2],"b":true}');
        expect(rowsFor(draft, new Set(), '2').map((r) => r.key)).toEqual(['', 'a', '1']);
    });
});
describe('JsonEditor', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });
    it('binds objects and preserves invalid input until it is fixed', async () => {
        const { editor, host, fixture, root } = await setup(Host);
        expect(root.querySelector('.cm-content')?.getAttribute('aria-label')).toBe('Conditions');
        editor.setText('{"bad":');
        await fixture.whenStable();
        expect(editor.issue()).toBeTruthy();
        expect(host.value().role).toBe('editor');
        expect(editor.getText()).toBe('{"bad":');
        editor.setText('{"a":false}');
        await fixture.whenStable();
        expect(host.value()).toEqual({ a: false });
        expect(editor.getText()).toBe('{"a":false}');
        expect(editor.issue()).toBeUndefined();
        host.value.set({ new: 1 });
        await fixture.whenStable();
        expect(editor.get()).toEqual({ new: 1 });
        expect(editor.cursor().undo).toBe(false);
    });
    it('keeps history across modes and blocks writes in view and readonly', async () => {
        const { editor, host, fixture } = await setup(Host);
        editor.setText('[1,2]');
        editor.setMode('tree');
        await fixture.whenStable();
        editor.remove(editor.rows()[1]);
        expect(editor.get()).toEqual([2]);
        editor.undo();
        expect(editor.get()).toEqual([1, 2]);
        editor.redo();
        expect(editor.get()).toEqual([2]);
        editor.setMode('view');
        editor.setText('0');
        editor.undo();
        expect(editor.get()).toEqual([2]);
        host.readonly.set(true);
        editor.setMode('text');
        await fixture.whenStable();
        editor.setText('false');
        expect(editor.get()).toEqual([2]);
    });
    it('updates keys and values without mutating caller data', async () => {
        const { editor, host, fixture, root } = await setup(Host);
        const initial = host.value();
        editor.setMode('tree');
        await fixture.whenStable();
        const key = root.querySelector<HTMLInputElement>('input.p-jsoneditor-key')!;
        key.value = 'name';
        key.dispatchEvent(new Event('change'));
        await fixture.whenStable();
        expect(host.value().name).toBe('editor');
        expect(initial.role).toBe('editor');
        editor.add(editor.rows()[0]);
        expect(host.value().key).toBeNull();
        editor.collapseAll();
        expect(editor.rows().length).toBe(5);
        editor.expandAll();
        expect(editor.rows().length).toBe(7);
        editor.setMode('form');
        await fixture.whenStable();
        root.querySelector<HTMLInputElement>('input[type=checkbox]')!.click();
        expect(host.value().active).toBe(false);
    });
    it('propagates classic form errors and resets the document', async () => {
        const { editor, host, fixture } = await setup(Classic);
        editor.setText('[');
        expect(host.control.invalid).toBe(true);
        expect(host.control.value).toEqual({ a: 1 });
        editor.setText('false');
        expect(host.control.value).toBe(false);
        expect(host.control.valid).toBe(true);
        host.control.reset();
        await fixture.whenStable();
        expect(editor.getText()).toBe('null');
        host.control.disable();
        await fixture.whenStable();
        editor.setText('2');
        expect(editor.get()).toBeNull();
    });
    it('reports parse errors to signal forms without publishing a partial document', async () => {
        const { editor, host, fixture } = await setup(Signals);
        editor.setText('{"role":');
        await fixture.whenStable();
        expect(host.data().conditions).toBeNull();
        expect(host.fields.conditions().invalid()).toBe(true);
        editor.setText('{"role":"admin"}');
        await fixture.whenStable();
        expect(host.data().conditions).toEqual({ role: 'admin' });
        expect(host.fields.conditions().valid()).toBe(true);
    });
});
