import { reportValidityToElementInternals } from './validity';

/**
 * Input types that block implicit submission, as defined by the HTML spec.
 * A form with no submit button is only submitted on Enter when it contains
 * exactly one field of these types.
 */
const IMPLICIT_SUBMISSION_BLOCKING_TYPES = [
  'text',
  'search',
  'url',
  'tel',
  'email',
  'password',
  'date',
  'month',
  'week',
  'time',
  'datetime-local',
  'number',
];

/**
 * Syncs a form associated component's value and validity with its parent
 * form through ElementInternals.
 *
 * The value is submitted under `name` when it is provided, so a name set as
 * a property is used even though it is not reflected to the host attribute.
 * When `name` is omitted, the value is submitted under the host's `name`
 * attribute. Disabled components are left out of the form data.
 *
 * Validity is read from the native control, so it only reflects constraint
 * attributes already applied to it. Call this when the value, disabled or
 * required state changes, and again after each render so validity picks up
 * every constraint.
 *
 * @param internals The component's ElementInternals.
 * @param value The value to submit.
 * @param disabled Whether the component is disabled, either directly or
 * through a disabled ancestor fieldset.
 * @param nativeElement The native control whose validity is reported.
 * @param name The name to submit the value under.
 */
export const syncFormInternals = (
  internals: ElementInternals,
  value: string,
  disabled: boolean,
  nativeElement: HTMLInputElement | HTMLTextAreaElement | null | undefined,
  name?: string
): void => {
  /**
   * ElementInternals may not be fully available in test environments,
   * so the method is checked before it is called.
   */
  if (typeof internals.setFormValue === 'function') {
    if (disabled) {
      internals.setFormValue(null);
    } else if (name) {
      const formData = new FormData();
      formData.append(name, value);
      /**
       * The value is passed as the state so `formStateRestoreCallback`
       * receives the string rather than the form data.
       */
      internals.setFormValue(formData, value);
    } else {
      internals.setFormValue(value);
    }
  }

  reportValidityToElementInternals(nativeElement, internals);
};

/**
 * Resets native controls rendered inside a shadow root. A parent form's
 * reset does not reach controls inside a shadow root, and Safari keeps an
 * autofilled control highlighted when its value is cleared by script. A form
 * reset clears the autofilled state, so each control is reset through a
 * temporary form in its shadow root. The `form` attribute points the control
 * at that form without moving it, so focus and element references are kept.
 *
 * Call this from `formResetCallback` before the component clears its value.
 *
 * @param nativeElements The native controls to reset.
 */
export const resetNativeControls = (
  nativeElements: (HTMLInputElement | HTMLTextAreaElement | null | undefined)[]
): void => {
  for (const nativeElement of nativeElements) {
    if (!nativeElement) {
      continue;
    }

    const root = nativeElement.getRootNode() as ShadowRoot;
    if (!('host' in root)) {
      continue;
    }

    const form = document.createElement('form');
    form.id = 'ion-native-reset';
    root.appendChild(form);
    nativeElement.setAttribute('form', form.id);

    /**
     * The form is reset only when the browser supports it, since
     * test environments may not.
     */
    if (typeof form.reset === 'function') {
      form.reset();
    }

    nativeElement.removeAttribute('form');
    form.remove();
  }
};

/**
 * Submits the parent form the way the browser does when Enter is pressed in
 * a native text field. A native control inside a shadow root has no form
 * owner, so the browser never submits the form on its own.
 *
 * When the form has a submit button, the first one is clicked, which does
 * nothing if that button is disabled. Otherwise the form is only submitted
 * when this component is its only field that blocks implicit submission.
 *
 * @param internals The component's ElementInternals.
 */
export const submitFormImplicitly = (internals: ElementInternals): void => {
  const form = internals.form;
  if (!form) {
    return;
  }

  const elements = Array.from(form.elements) as HTMLElement[];

  /**
   * `form.elements` leaves out image buttons, so the default button is
   * found by querying the form's document or shadow root instead. The query
   * returns elements in tree order, and checking each element's `form` keeps
   * the buttons owned by this form, including those outside it that use the
   * `form` attribute.
   */
  const root = form.getRootNode() as Document | ShadowRoot;
  const defaultButton = Array.from(root.querySelectorAll<HTMLButtonElement | HTMLInputElement>('button, input')).find(
    (el) => el.form === form && (el.type === 'submit' || el.type === 'image')
  );

  if (defaultButton) {
    if (!defaultButton.disabled) {
      defaultButton.click();
    }
    return;
  }

  const blockingFields = elements.filter((el) => {
    if (el instanceof HTMLInputElement) {
      return IMPLICIT_SUBMISSION_BLOCKING_TYPES.includes(el.type);
    }
    return el.tagName === 'ION-INPUT' || el.tagName === 'ION-SEARCHBAR';
  });

  if (blockingFields.length === 1) {
    form.requestSubmit();
  }
};

/**
 * Submits the parent form when Enter is pressed in a component whose native
 * text field is inside its shadow root. The submission waits until the
 * keydown finishes dispatching so any listener can cancel it with
 * `preventDefault()`. An Enter that confirms an IME candidate is skipped.
 * Safari reports it with `isComposing` false but `keyCode` 229.
 *
 * @param ev The keydown event from the native text field.
 * @param internals The component's ElementInternals.
 */
export const submitFormOnEnter = (ev: KeyboardEvent, internals: ElementInternals): void => {
  if (ev.key === 'Enter' && !ev.isComposing && ev.keyCode !== 229) {
    setTimeout(() => {
      if (!ev.defaultPrevented) {
        submitFormImplicitly(internals);
      }
    });
  }
};
