import assert from 'node:assert/strict';
import { before, describe, it } from 'node:test';
import { indexManifest, renderComponent } from '../build-llm-docs.mjs';
import { buildManifest } from '../build-manifest.mjs';

// Reads the built library, the API docs and demos.json, so run the docs content build first
let manifest;
const page = (name) => manifest.components.find((c) => c.name === name);

before(() => {
    manifest = buildManifest();
});

describe('manifest docs pages', () => {
    it('includes every docs page, also when the doc folder is not lowercase', () => {
        assert.ok(page('image'), 'the Image page (doc/Image) is missing');
        assert.equal(page('image').url, 'https://optimus.openng.org/image');
        assert.ok(manifest.guides.some((g) => g.name === 'installation'));
        assert.ok(!page('llms'), 'guide pages must not be listed as components');
    });

    it('links each page to the entry points of the components it documents', () => {
        assert.deepEqual(page('avatar').entryPoints, ['avatar', 'avatargroup']);
        assert.deepEqual(page('button').api, ['Button', 'ButtonDirective', 'ButtonGroup']);
        assert.ok(page('table').tokens.every((t) => t.name.startsWith('datatable.')));
        for (const component of manifest.components) assert.ok(component.entryPoints?.length, `${component.name} links no entry point`);
    });

    it('keeps shared services and types as related imports instead of linking the api entry point', () => {
        assert.deepEqual(page('tooltip').entryPoints, ['tooltip']);
        assert.deepEqual(page('confirmdialog').related, [
            { name: 'ConfirmationService', kind: 'service', import: '@openng/optimus-ui/api' },
            { name: 'Confirmation', kind: 'interface', import: '@openng/optimus-ui/api' }
        ]);
    });

    it('documents every entry point that has components, except the internal engines', () => {
        const withoutDocs = manifest.entryPoints.filter((e) => e.declarations?.length && !e.docs && !e.internal && !/^(icons\/|api$|bind$|classnames$|motion$)/.test(e.name));
        assert.deepEqual(
            withoutDocs.map((e) => e.name),
            []
        );
        for (const [entry, docs] of Object.entries({ buttongroup: 'button', inputgroupaddon: 'inputgroup', overlaybadge: 'badge', fielderror: 'fielderror', steps: 'steps', diagram: 'diagram' })) {
            assert.equal(manifest.entryPoints.find((e) => e.name === entry)?.docs, docs, `${entry} is documented by ${docs}`);
        }
        for (const name of ['pdfengine', 'editorengine']) {
            const engine = manifest.entryPoints.find((e) => e.name === name);
            assert.ok(engine.internal && !engine.docs, `${name} is internal`);
        }
    });

    it('reads the sub pages of a nested page such as Diagram, and a description in single quotes', () => {
        assert.ok(page('diagram').sections.length > 100);
        assert.ok(page('diagram').sections.some((s) => s.id === 'setup-usage'));
        assert.ok(page('terminal').description.startsWith('Terminal is a text based user interface'));
    });

    it('describes an entry point by the component that gives it its name and hides the internal inputs', () => {
        assert.match(manifest.entryPoints.find((e) => e.name === 'stepper').description, /^Stepper is a component/);
        for (const entry of manifest.entryPoints) for (const d of entry.declarations ?? []) assert.ok(!d.inputs?.some((i) => i.name.startsWith('_')), `${d.className} lists an internal input`);
    });

    it('orders sections as the page shows them', () => {
        const ids = page('avatar').sections.map((s) => s.id);
        assert.deepEqual(ids.slice(0, 3), ['label', 'icon', 'image']);
    });
});

describe('renderComponent', () => {
    it('renders imports, selectors, allowed values, defaults and two-way bindings from the manifest', () => {
        const index = indexManifest(manifest);
        const button = renderComponent(page('button'), index);
        assert.match(button, /import \{ ButtonModule, Button, ButtonDirective, (ButtonIcon, ButtonLabel|ButtonLabel, ButtonIcon) \} from '@openng\/optimus-ui\/button';/);
        assert.match(button, /Selector: `p-button`/);
        const iconPos = button.split('\n').find((line) => line.startsWith('| `iconPos`'));
        assert.ok(iconPos?.endsWith("| `'left'` |") || iconPos?.includes("`'left'`"), 'iconPos default');
        for (const value of ['top', 'bottom', 'left', 'right']) assert.ok(iconPos.includes(`"${value}"`), `iconPos allows ${value}`);
        assert.match(button, /\| `button.primary.background` \| `--p-button-primary-background` \| Primary background of root \|/);

        assert.match(renderComponent(page('dialog'), index), /Two-way: `\[\(visible\)\]`/);
        assert.match(renderComponent(page('select'), index), /works with `ngModel`, `formControl` and `formControlName`/);
        assert.match(renderComponent(page('confirmdialog'), index), /import \{ ConfirmationService, Confirmation \} from '@openng\/optimus-ui\/api';/);
    });
});
