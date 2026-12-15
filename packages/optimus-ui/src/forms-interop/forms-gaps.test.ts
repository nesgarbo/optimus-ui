import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { form, FormField } from '@angular/forms/signals';
import { By } from '@angular/platform-browser';
import { ColorPicker, ColorPickerModule } from '@openng/optimus-ui/colorpicker';
import { InputMaskModule } from '@openng/optimus-ui/inputmask';
import { describe, expect, it } from 'vitest';

@Component({
    standalone: true,
    imports: [FormField, ColorPickerModule, InputMaskModule],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <p-colorpicker id="color" [inline]="true" [formField]="f.color" />
        <input id="directive" pInputMask="99-99" [formField]="f.masked" />
    `
})
class Host {
    readonly model = signal({ color: '#1976d2', masked: '' });
    readonly f = form(this.model);
}

describe('forms interop: colorpicker and the mask directive with [formField]', () => {
    let fixture: ComponentFixture<Host>;
    let host: Host;

    const instance = <T>(id: string) => fixture.debugElement.query(By.css(`#${id}`)).componentInstance as T;
    const settle = async () => {
        fixture.detectChanges();
        await fixture.whenStable();
    };
    const setup = async () => {
        TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
        fixture = TestBed.createComponent(Host);
        host = fixture.componentInstance;
        await settle();
    };

    describe('colorpicker', () => {
        it('writes the picked color to the field as hex', async () => {
            await setup();
            const picker = instance<ColorPicker>('color');

            picker.value = { h: 0, s: 100, b: 100 };
            picker.updateModel();
            await settle();
            expect(host.f.color().value()).toBe('#ff0000');
        });

        it('shows a color written to the field', async () => {
            await setup();
            host.f.color().value.set('#00ff00');
            await settle();
            expect(instance<ColorPicker>('color').value).toEqual({ h: 120, s: 100, b: 100 });
        });
    });

    describe('pInputMask directive on a native input', () => {
        it('shows the field value in the masked input', async () => {
            await setup();
            const input = fixture.nativeElement.querySelector('#directive') as HTMLInputElement;

            host.f.masked().value.set('12-34');
            await settle();
            expect(input.value).toBe('12-34');
        });

        it('writes the typed text to the field and marks it touched on blur', async () => {
            await setup();
            const input = fixture.nativeElement.querySelector('#directive') as HTMLInputElement;

            input.focus();
            for (const char of '1234') {
                const code = char.charCodeAt(0);

                input.dispatchEvent(new KeyboardEvent('keypress', { bubbles: true, cancelable: true, charCode: code, keyCode: code, which: code } as KeyboardEventInit));
            }
            await new Promise((resolve) => setTimeout(resolve, 20));
            await settle();
            expect(host.f.masked().value()).toBe('12-34');

            input.dispatchEvent(new Event('blur'));
            await settle();
            expect(host.f.masked().touched()).toBe(true);
        });
    });
});
