import { Component, provideZonelessChangeDetection, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ImageViewerItem } from '@openng/optimus-ui/types/imageviewer';
import { ImageViewer, ImageViewerModule } from './imageviewer';

const picture = (color: string, width = 400, height = 300) => `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="${color}"/></svg>`)}`;

const gallery: ImageViewerItem[] = [
    { src: picture('crimson'), caption: 'Red', fileName: 'red.svg' },
    { src: picture('seagreen'), caption: 'Green', thumbnail: picture('green', 40, 40) },
    { src: picture('royalblue'), alt: 'Blue square' }
];

@Component({
    imports: [ImageViewerModule],
    template: `<p-imageviewer [(visible)]="visible" [(index)]="index" [images]="images()" [loop]="loop()" [closeOnBackdrop]="backdrop()" (onShow)="shown = shown + 1" (onHide)="hidden = hidden + 1" />`
})
class Host {
    viewer = viewChild.required(ImageViewer);
    visible = signal(false);
    index = signal(0);
    images = signal<ImageViewerItem[]>(gallery);
    loop = signal(false);
    backdrop = signal(true);
    shown = 0;
    hidden = 0;
}

async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const settle = async () => {
        await fixture.whenStable();
        await new Promise((resolve) => setTimeout(resolve));
        await fixture.whenStable();
    };
    const host = fixture.componentInstance;
    const root = fixture.nativeElement as HTMLElement;
    const dialog = () => root.querySelector('dialog')!;
    const action = (name: string) => root.querySelector<HTMLElement>(`[data-action="${name}"]`)!;
    const open = async () => {
        host.visible.set(true);
        await settle();
        await vi.waitFor(() => expect(host.viewer().loaded()).toBe(true));
    };

    return { fixture, host, root, dialog, action, open, settle, viewer: () => host.viewer() };
}

const key = (target: HTMLElement, value: string, init: KeyboardEventInit = {}) => target.dispatchEvent(new KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true, ...init }));

describe('ImageViewer', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    });

    it('opens as a modal dialog and closes with the model', async () => {
        const { host, dialog, open, settle } = await setup();

        expect(dialog().open).toBe(false);
        await open();
        expect(dialog().open).toBe(true);
        expect(host.shown).toBe(1);
        expect(dialog().getAttribute('aria-label')).toBe('Image viewer');

        host.visible.set(false);
        await settle();
        expect(dialog().open).toBe(false);
        expect(host.hidden).toBe(1);
    });

    it('closes with Escape and with the close button, and writes the model back', async () => {
        const { host, dialog, action, open, settle } = await setup();

        await open();
        dialog().dispatchEvent(new Event('cancel', { cancelable: true }));
        await settle();
        expect(host.visible()).toBe(false);
        expect(dialog().open).toBe(false);

        await open();
        action('close').click();
        await settle();
        expect(host.visible()).toBe(false);
    });

    it('moves between images with the buttons, the keys and the thumbnails', async () => {
        const { host, root, dialog, action, open, settle } = await setup();

        await open();
        expect(root.querySelector('.p-imageviewer-counter')?.textContent?.trim()).toBe('1 of 3');
        expect(action('previous').hasAttribute('disabled')).toBe(true);

        action('next').click();
        await settle();
        expect(host.index()).toBe(1);

        key(dialog(), 'ArrowRight');
        await settle();
        expect(host.index()).toBe(2);
        expect(action('next').hasAttribute('disabled')).toBe(true);

        key(dialog(), 'Home');
        await settle();
        expect(host.index()).toBe(0);

        root.querySelectorAll<HTMLElement>('.p-imageviewer-thumbnail')[2].click();
        await settle();
        expect(host.index()).toBe(2);
        expect(root.querySelectorAll('.p-imageviewer-thumbnail')[2].getAttribute('aria-current')).toBe('true');
    });

    it('loops from the last image to the first when asked', async () => {
        const { host, viewer, open, settle } = await setup();

        host.loop.set(true);
        host.index.set(2);
        await open();
        viewer().next();
        await settle();
        expect(host.index()).toBe(0);
        viewer().previous();
        await settle();
        expect(host.index()).toBe(2);
    });

    it('shows the caption, the thumbnail source and the text alternative', async () => {
        const { root, open } = await setup();

        await open();
        expect(root.querySelector('.p-imageviewer-caption')?.textContent).toBe('Red');
        expect(root.querySelector('.p-imageviewer-image')?.getAttribute('alt')).toBe('Red');
        expect(root.querySelectorAll('.p-imageviewer-thumbnail img')[1].getAttribute('src')).toBe(gallery[1].thumbnail);
        expect(root.querySelector('[data-action="download"]')?.getAttribute('download')).toBe('red.svg');
    });

    it('zooms with the buttons and the keys inside the limits, and resets', async () => {
        const { viewer, action, dialog, open, settle } = await setup();

        await open();
        expect(viewer().zoom()).toBe(1);
        expect(action('zoomOut').hasAttribute('disabled')).toBe(true);

        action('zoomIn').click();
        await settle();
        expect(viewer().zoom()).toBe(1.5);

        key(dialog(), '+');
        key(dialog(), '+');
        expect(viewer().zoom()).toBe(2.5);

        for (let i = 0; i < 40; i++) key(dialog(), '+');
        expect(viewer().zoom()).toBe(8);
        expect(action('zoomIn').hasAttribute('disabled')).toBe(false);
        await settle();
        expect(action('zoomIn').hasAttribute('disabled')).toBe(true);

        key(dialog(), '0');
        expect(viewer().zoom()).toBe(1);
        expect(viewer().panX()).toBe(0);
    });

    it('zooms with the wheel around the cursor and doubles click back to the fitted view', async () => {
        const { viewer, root, open, settle } = await setup();
        const stage = () => root.querySelector<HTMLElement>('.p-imageviewer-stage')!;

        await open();
        const box = stage().getBoundingClientRect();
        const wheel = new WheelEvent('wheel', { deltaY: -400, clientX: box.left + box.width / 2 + 100, clientY: box.top + box.height / 2, bubbles: true, cancelable: true });

        stage().dispatchEvent(wheel);
        await settle();
        expect(wheel.defaultPrevented).toBe(true);
        expect(viewer().zoom()).toBeGreaterThan(1);

        stage().dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
        await settle();
        expect(viewer().zoom()).toBe(1);

        stage().dispatchEvent(new MouseEvent('dblclick', { bubbles: true, clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 }));
        await settle();
        expect(viewer().zoom()).toBe(2.5);
    });

    it('pans by dragging a zoomed image and keeps it inside the stage', async () => {
        const { viewer, root, open, settle } = await setup();
        const stage = () => root.querySelector<HTMLElement>('.p-imageviewer-stage')!;
        const pointer = (type: string, x: number, y: number) => stage().dispatchEvent(new PointerEvent(type, { pointerId: 1, clientX: x, clientY: y, button: 0, bubbles: true }));

        await open();
        viewer().zoomBy(2);
        await settle();

        pointer('pointerdown', 300, 300);
        pointer('pointermove', 320, 330);
        pointer('pointermove', 340, 360);
        await settle();
        expect(viewer().panX()).toBeGreaterThan(0);
        expect(root.querySelector('.p-imageviewer-stage')?.classList.contains('is-dragging')).toBe(true);

        pointer('pointermove', 9000, 9000);
        const image = root.querySelector<HTMLImageElement>('.p-imageviewer-image')!;
        const limit = (image.clientWidth * viewer().zoom() - stage().clientWidth) / 2;

        expect(viewer().panX()).toBeLessThanOrEqual(Math.max(0, limit) + 0.001);
        pointer('pointerup', 9000, 9000);
        await settle();
        expect(viewer().dragging()).toBe(false);
        expect(viewer().visible()).toBe(true);
    });

    it('rotates and flips the image, and a new image starts from the fitted view', async () => {
        const { viewer, action, root, open, settle } = await setup();

        await open();
        action('rotateRight').click();
        action('rotateRight').click();
        action('rotateLeft').click();
        action('flipHorizontal').click();
        await settle();
        expect(viewer().rotation()).toBe(90);
        expect(viewer().flipX()).toBe(true);
        expect(root.querySelector<HTMLElement>('.p-imageviewer-image')!.style.transform).toContain('rotate(90deg)');
        expect(root.querySelector<HTMLElement>('.p-imageviewer-image')!.style.transform).toMatch(/scale\(-/);

        viewer().next();
        await settle();
        expect(viewer().rotation()).toBe(0);
        expect(viewer().flipX()).toBe(false);
    });

    it('closes when the empty area around the image is clicked, unless it is turned off', async () => {
        const { host, root, open, settle } = await setup();
        const stage = () => root.querySelector<HTMLElement>('.p-imageviewer-stage')!;
        const click = () => {
            stage().dispatchEvent(new PointerEvent('pointerdown', { pointerId: 2, clientX: 5, clientY: 5, button: 0, bubbles: true }));
            stage().dispatchEvent(new PointerEvent('pointerup', { pointerId: 2, clientX: 5, clientY: 5, button: 0, bubbles: true }));
        };

        host.backdrop.set(false);
        await open();
        click();
        await settle();
        expect(host.visible()).toBe(true);

        host.backdrop.set(true);
        await settle();
        click();
        await settle();
        expect(host.visible()).toBe(false);
    });

    it('shows a message when an image cannot load and has no controls for one image', async () => {
        const { host, root, viewer, settle } = await setup();

        host.images.set([{ src: 'data:image/png;base64,not-an-image' }]);
        host.visible.set(true);
        await settle();
        await vi.waitFor(() => expect(viewer().failed()).toBe(true));
        await settle();
        expect(root.querySelector('[role="alert"]')?.textContent).toContain('could not be loaded');
        expect(root.querySelector('[data-action="next"]')).toBeNull();
        expect(root.querySelector('.p-imageviewer-thumbnails')).toBeNull();
    });

    it('opens at an image with open() and takes translated texts', async () => {
        const { viewer, root, settle } = await setup();

        viewer().open(1);
        await settle();
        expect(viewer().position()).toBe(1);
        expect(root.querySelector('dialog')?.open).toBe(true);
        expect(root.querySelector('[data-action="close"]')?.getAttribute('aria-label')).toBe('Close');
    });
});
