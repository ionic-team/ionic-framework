import { Component, forwardRef, signal } from "@angular/core";
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from "@angular/forms";
import { IonInput } from "@ionic/angular";

// The form control is bound to this wrapper, not to the ion-input inside it.
@Component({
  selector: 'app-input-wrapper',
  template: `
    <ion-input
      label="Wrapped"
      errorText="Wrapped is required"
      [value]="value()"
      (ionInput)="onChange($any($event.target).value)"
      (ionBlur)="onTouched()"
    ></ion-input>
  `,
  standalone: true,
  imports: [IonInput],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => InputWrapperComponent), multi: true }],
})
export class InputWrapperComponent implements ControlValueAccessor {
  value = signal('');
  onChange: (value: string) => void = () => {};
  onTouched: () => void = () => {};

  writeValue(value: string): void {
    this.value.set(value);
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
}
