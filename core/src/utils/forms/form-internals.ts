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
 * Validity is read from the native control, which must already have every
 * constraint attribute applied. Call this after the component renders.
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

  const defaultButton = elements.find((el) => {
    if (el instanceof HTMLButtonElement) {
      return el.type === 'submit';
    }
    if (el instanceof HTMLInputElement) {
      return el.type === 'submit' || el.type === 'image';
    }
    return false;
  }) as HTMLButtonElement | HTMLInputElement | undefined;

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
    return el.tagName === 'ION-INPUT';
  });

  if (blockingFields.length === 1) {
    form.requestSubmit();
  }
};
