import { Component } from "@angular/core";
import { FormBuilder, FormControl, FormsModule, ReactiveFormsModule, Validators } from "@angular/forms";
import { IonInput, IonRadioGroup, IonRadio } from "@ionic/angular";
import { ValueAccessorTestComponent } from "../value-accessor-test/value-accessor-test.component";

@Component({
  selector: 'app-radio-group',
  templateUrl: 'radio-group.component.html',
  standalone: true,
  imports: [
    IonInput,
    IonRadioGroup,
    IonRadio,
    ReactiveFormsModule,
    FormsModule,
    ValueAccessorTestComponent
  ]
})
export class RadioGroupComponent {

  form = this.fb.group({
    radioGroup: ['1', Validators.required],
  });

  otherControl = new FormControl('', Validators.required);

  constructor(private fb: FormBuilder) { }

}
