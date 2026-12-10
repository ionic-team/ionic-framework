import type { ComponentInterface, EventEmitter } from '@stencil/core';
import {
  AttachInternals,
  Build,
  Component,
  Element,
  Event,
  Host,
  Listen,
  Method,
  Prop,
  State,
  Watch,
  forceUpdate,
  h,
} from '@stencil/core';
import type { ClickController, NotchController, StartEndContainerController } from '@utils/forms';
import {
  createClearButtonPressController,
  createClickController,
  createNotchController,
  createStartEndContainerController,
  checkInvalidState,
  createAriaReferenceController,
  getSlottedClickContent,
  getVisibleText,
  submitFormImplicitly,
  syncFormInternals,
  syncValueOnPageRestore,
} from '@utils/forms';
import type { Attributes } from '@utils/helpers';
import { inheritAriaAttributes, debounceEvent, inheritAttributes, componentOnReady, raf } from '@utils/helpers';
import { printIonWarning } from '@utils/logging';
import { createSlotMutationController } from '@utils/slot-mutation-controller';
import type { SlotMutationController } from '@utils/slot-mutation-controller';
import { createColorClasses, hostContext } from '@utils/theme';
import { closeCircle, closeSharp } from 'ionicons/icons';

import { config } from '../../global/config';
import { getIonTheme } from '../../global/ionic-global';
import type { AutocompleteTypes, Color, TextFieldTypes } from '../../interface';

import type { InputChangeEventDetail, InputInputEventDetail } from './input-interface';
import { getCounterText } from './input.utils';

/**
 * @virtualProp {"ios" | "md"} mode - The mode determines the platform behaviors of the component.
 * @virtualProp {"ios" | "md" | "ionic"} theme - The theme determines the visual appearance of the component.
 *
 * @slot label - The label text to associate with the input. Use the `labelPlacement` property to control where the label is placed relative to the input. Use this if you need to render a label with custom HTML. (EXPERIMENTAL)
 * @slot start - Content to display at the leading edge of the input. (EXPERIMENTAL)
 * @slot end - Content to display at the trailing edge of the input. (EXPERIMENTAL)
 *
 * @part wrapper - The clickable label element that wraps the entire form field (label text, slots, and native input).
 * @part container - The inner wrapper element that directly contains the native input element.
 * @part label - The label text describing the input.
 * @part native - The native input element.
 * @part supporting-text - Supporting text displayed beneath the input.
 * @part helper-text - Supporting text displayed beneath the input when the input is valid.
 * @part error-text - Supporting text displayed beneath the input when the input is invalid and touched.
 * @part counter - The character counter displayed when the counter property is set.
 * @part bottom - The container element for helper text, error text, and counter.
 * @part start - The wrapper element for the content in the start slot.
 * @part control - The wrapper element containing the label and the native input. The `"ionic"` theme flattens this wrapper, so it cannot be given a box of its own there.
 * @part end - The wrapper element for the content in the end slot and the clear button.
 * @part clear-button - The button that clears the input. Only applies when `clearInput` is set to `true`.
 */
@Component({
  tag: 'ion-input',
  styleUrls: {
    ios: 'input.ios.scss',
    md: 'input.md.scss',
    ionic: 'input.ionic.scss',
  },
  /**
   * `delegatesFocus` is not used. With it, Chrome selects the value when the
   * label of an input that has a value is clicked, and does not forward the
   * click to the input. Focus on the host is routed to the native input in
   * `componentDidLoad` instead.
   */
  shadow: true,
  formAssociated: true,
})
export class Input implements ComponentInterface {
  private nativeInput?: HTMLInputElement;
  private inputId = `ion-input-${inputIds++}`;
  private helperTextId = `${this.inputId}-helper-text`;
  private errorTextId = `${this.inputId}-error-text`;
  private labelTextId = `${this.inputId}-label`;
  private referencedLabelId = `${this.inputId}-labelledby`;
  private referencedDescriptionId = `${this.inputId}-describedby`;

  /**
   * The `aria-labelledby` and `aria-describedby` values set on the host. They
   * are kept apart from the other inherited attributes because the IDs they
   * reference cannot be reached from inside the shadow root.
   */
  private labelledByIds?: string;
  private describedByIds?: string;
  private inheritedAttributes: Attributes = {};
  private isComposing = false;
  private slotMutationController?: SlotMutationController;
  private notchController?: NotchController;
  private notchSpacerEl: HTMLElement | undefined;
  private startEndContainerController?: StartEndContainerController;
  private startContainerEl: HTMLElement | undefined;
  private endContainerEl: HTMLElement | undefined;
  private clickController?: ClickController;

  private originalIonInput?: EventEmitter<InputInputEventDetail>;

  /**
   * `true` if the input was cleared as a result of the user typing
   * with `clearOnEdit` enabled.
   *
   * Resets when the input loses focus.
   */
  private didInputClearOnEdit = false;

  /**
   * The value of the input when the input is focused.
   */
  private focusedValue?: string | number | null;

  /**
   * The `hasFocus` state ensures the focus class is
   * added regardless of how the element is focused.
   * The `ion-focused` class only applies when focused
   * via tabbing, not by clicking.
   * The `has-focus` logic was added to ensure the class
   * is applied in both cases.
   */
  @State() hasFocus = false;

  /**
   * Track validation state for proper aria-live announcements
   */
  @State() isInvalid = false;

  /** Keeps the clear button visible for the duration of a press. */
  @State() isClearButtonPressed = false;

  private readonly clearButtonPressController = createClearButtonPressController(
    (isPressed) => (this.isClearButtonPressed = isPressed)
  );

  private readonly ariaReferenceController = createAriaReferenceController(
    () => this.el,
    () => forceUpdate(this)
  );

  @Element() el!: HTMLIonInputElement;

  @AttachInternals() internals!: ElementInternals;

  private validationObserver?: MutationObserver;

  /**
   * Watches the text of the slotted label so the accessible name of the
   * native input updates when the label text changes in place.
   */
  private labelTextObserver?: MutationObserver;
  private observedLabel?: Element | null;

  /**
   * The color to use from your application's color palette.
   * Default options are: `"primary"`, `"secondary"`, `"tertiary"`, `"success"`, `"warning"`, `"danger"`, `"light"`, `"medium"`, and `"dark"`.
   * For more information on colors, see [theming](/docs/theming/basics).
   */
  @Prop({ reflect: true }) color?: Color;

  /**
   * Indicates whether and how the text value should be automatically capitalized as it is entered/edited by the user.
   * Available options: `"off"`, `"none"`, `"on"`, `"sentences"`, `"words"`, `"characters"`.
   */
  @Prop() autocapitalize = 'off';

  /**
   * Indicates whether the value of the control can be automatically completed by the browser.
   */
  @Prop() autocomplete: AutocompleteTypes = 'off';

  /**
   * Whether auto correction should be enabled when the user is entering/editing the text value.
   */
  @Prop() autocorrect: boolean = false;

  /**
   * Sets the [`autofocus` attribute](https://developer.mozilla.org/en-US/docs/Web/HTML/Global_attributes/autofocus) on the native input element.
   *
   * This may not be sufficient for the element to be focused on page load. See [managing focus](/docs/developing/managing-focus) for more information.
   */
  @Prop() autofocus = false;

  /**
   * If `true`, a clear icon will appear in the input when there is a value. Clicking it clears the input.
   */
  @Prop() clearInput = false;

  /**
   * The icon to use for the clear button. Only applies when `clearInput` is set to `true`.
   */
  @Prop() clearInputIcon?: string;

  /**
   * If `true`, the value will be cleared after focus upon edit. Defaults to `true` when `type` is `"password"`, `false` for all other types.
   */
  @Prop() clearOnEdit?: boolean;

  /**
   * If `true`, a character counter will display the ratio of characters used and the total character limit. Developers must also set the `maxlength` property for the counter to be calculated correctly.
   */
  @Prop() counter = false;

  /**
   * A callback used to format the counter text.
   * By default the counter text is set to "itemLength / maxLength".
   *
   * See https://ionicframework.com/docs/troubleshooting/runtime#accessing-this
   * if you need to access `this` from within the callback.
   */
  @Prop() counterFormatter?: (inputLength: number, maxLength: number) => string;

  /**
   * Set the amount of time, in milliseconds, to wait to trigger the `ionInput` event after each keystroke.
   */
  @Prop() debounce?: number;

  @Watch('debounce')
  protected debounceChanged() {
    const { ionInput, debounce, originalIonInput } = this;

    /**
     * If debounce is undefined, we have to manually revert the ionInput emitter in case
     * debounce used to be set to a number. Otherwise, the event would stay debounced.
     */
    this.ionInput = debounce === undefined ? originalIonInput ?? ionInput : debounceEvent(ionInput, debounce);
  }

  /**
   * If `true`, the user cannot interact with the input.
   */
  @Prop({ reflect: true }) disabled = false;

  /**
   * `true` when the input is disabled by an ancestor `<fieldset disabled>`.
   * The browser does not disable a native input inside a shadow root along
   * with the fieldset, so the state is tracked here instead.
   */
  @State() fieldsetDisabled = false;

  /**
   * A hint to the browser for which enter key to display.
   * Possible values: `"enter"`, `"done"`, `"go"`, `"next"`,
   * `"previous"`, `"search"`, and `"send"`.
   */
  @Prop() enterkeyhint?: 'enter' | 'done' | 'go' | 'next' | 'previous' | 'search' | 'send';

  /**
   * Text that is placed under the input and displayed when an error is detected.
   */
  @Prop() errorText?: string;

  /**
   * The fill for the item. If `"solid"` the item will have a background. If
   * `"outline"` the item will be transparent with a border. Only available when the theme is `"md"`.
   */
  @Prop() fill?: 'outline' | 'solid';

  /**
   * A hint to the browser for which keyboard to display.
   * Possible values: `"none"`, `"text"`, `"tel"`, `"url"`,
   * `"email"`, `"numeric"`, `"decimal"`, and `"search"`.
   */
  @Prop() inputmode?: 'none' | 'text' | 'tel' | 'url' | 'email' | 'numeric' | 'decimal' | 'search';

  /**
   * Text that is placed under the input and displayed when no error is detected.
   */
  @Prop() helperText?: string;

  /**
   * The visible label associated with the input.
   *
   * Use this if you need to render a plaintext label.
   *
   * The `label` property will take priority over the `label` slot if both are used.
   */
  @Prop() label?: string;

  /**
   * Where to place the label relative to the input.
   * `"start"`: The label will appear to the left of the input in LTR and to the right in RTL.
   * `"end"`: The label will appear to the right of the input in LTR and to the left in RTL.
   * `"floating"`: The label will appear smaller and above the input when the input is focused or it has a value. Otherwise it will appear on top of the input.
   * `"stacked"`: The label will appear smaller and above the input regardless even when the input is blurred or has no value.
   * `"fixed"`: The label has the same behavior as `"start"` except it also has a fixed width. Long text will be truncated with ellipses ("...").
   *
   * Defaults to "stacked" for the ionic theme, or "start" for all other themes.
   *
   * In the ionic theme, only the values "stacked" and "floating" are supported.
   */
  @Prop({ mutable: true }) labelPlacement?: 'start' | 'end' | 'floating' | 'stacked' | 'fixed';

  /**
   * The maximum value, which must not be less than its minimum (min attribute) value.
   */
  @Prop() max?: string | number;

  /**
   * If the value of the type attribute is `text`, `email`, `search`, `password`, `tel`, or `url`, this attribute specifies the maximum number of characters that the user can enter.
   */
  @Prop() maxlength?: number;

  /**
   * The minimum value, which must not be greater than its maximum (max attribute) value.
   */
  @Prop() min?: string | number;

  /**
   * If the value of the type attribute is `text`, `email`, `search`, `password`, `tel`, or `url`, this attribute specifies the minimum number of characters that the user can enter.
   */
  @Prop() minlength?: number;

  /**
   * If `true`, the user can enter more than one value. This attribute applies when the type attribute is set to `"email"`, otherwise it is ignored.
   */
  @Prop() multiple?: boolean;

  /**
   * The name of the control, which is submitted with the form data.
   */
  @Prop() name: string = this.inputId;

  /**
   * A regular expression that the value is checked against. The pattern must match the entire value, not just some subset. Use the title attribute to describe the pattern to help the user. This attribute applies when the value of the type attribute is `"text"`, `"search"`, `"tel"`, `"url"`, `"email"`, `"date"`, or `"password"`, otherwise it is ignored. When the type attribute is `"date"`, `pattern` will only be used in browsers that do not support the `"date"` input type natively. See https://developer.mozilla.org/en-US/docs/Web/HTML/Element/input/date for more information.
   */
  @Prop() pattern?: string;

  /**
   * Instructional text that shows before the input has a value.
   * This property applies only when the `type` property is set to `"email"`,
   * `"number"`, `"password"`, `"search"`, `"tel"`, `"text"`, or `"url"`, otherwise it is ignored.
   */
  @Prop() placeholder?: string;

  /**
   * If `true`, the user cannot modify the value.
   */
  @Prop({ reflect: true }) readonly = false;

  /**
   * If `true`, the user must fill in a value before submitting a form.
   */
  @Prop({ reflect: true }) required = false;

  /**
   * Set to `"soft"` for an input with slightly rounded corners, `"round"` for an input with fully
   * rounded corners, or `"rectangular"` for an input without rounded corners.
   * Defaults to `"round"` for the ionic theme, and `undefined` for all other themes.
   * Only applies when the fill is set to `"solid"` or `"outline"`.
   */
  @Prop() shape?: 'soft' | 'round' | 'rectangular';

  /**
   * If `true`, the element will have its spelling and grammar checked.
   */
  @Prop() spellcheck = false;

  /**
   * Works with the min and max attributes to limit the increments at which a value can be set.
   * Possible values are: `"any"` or a positive floating point number.
   */
  @Prop() step?: string;

  /**
   * The size of the input. If "large", it will have an increased height. By default the
   * size is medium. This property only applies to the `"ionic"` theme.
   */
  @Prop() size?: 'medium' | 'large' | 'xlarge' = 'medium';

  /**
   * The type of control to display. The default type is text.
   */
  @Prop() type: TextFieldTypes = 'text';

  /**
   * Whenever the type on the input changes we need
   * to update the internal type prop on the password
   * toggle so that that correct icon is shown.
   */
  @Watch('type')
  onTypeChange() {
    const passwordToggle = this.el.querySelector('ion-input-password-toggle');

    if (passwordToggle) {
      passwordToggle.type = this.type;
    }
  }

  /**
   * The value of the input.
   */
  @Prop({ mutable: true }) value?: string | number | null = '';

  /**
   * The `ionInput` event is fired each time the user modifies the input's value.
   * Unlike the `ionChange` event, the `ionInput` event is fired for each alteration
   * to the input's value. This typically happens for each keystroke as the user types.
   *
   * For elements that accept text input (`type=text`, `type=tel`, etc.), the interface
   * is [`InputEvent`](https://developer.mozilla.org/en-US/docs/Web/API/InputEvent); for others,
   * the interface is [`Event`](https://developer.mozilla.org/en-US/docs/Web/API/Event). If
   * the input is cleared on edit, the type is `null`.
   */
  @Event() ionInput!: EventEmitter<InputInputEventDetail>;

  /**
   * The `ionChange` event is fired when the user modifies the input's value.
   * Unlike the `ionInput` event, the `ionChange` event is only fired when changes
   * are committed, not as the user types.
   *
   * Depending on the way the users interacts with the element, the `ionChange`
   * event fires at a different moment:
   * - When the user commits the change explicitly (e.g. by selecting a date
   * from a date picker for `<ion-input type="date">`, pressing the "Enter" key, etc.).
   * - When the element loses focus after its value has changed: for elements
   * where the user's interaction is typing.
   *
   * This event will not emit when programmatically setting the `value` property.
   */
  @Event() ionChange!: EventEmitter<InputChangeEventDetail>;

  /**
   * Emitted when the input loses focus.
   */
  @Event() ionBlur!: EventEmitter<FocusEvent>;

  /**
   * Emitted when the input has focus.
   */
  @Event() ionFocus!: EventEmitter<FocusEvent>;

  /**
   * Update the native input element when the value changes
   */
  @Watch('value')
  protected valueChanged() {
    const nativeInput = this.nativeInput;
    const value = this.getValue();
    if (nativeInput && nativeInput.value !== value && !this.isComposing) {
      /**
       * Assigning the native input's value on attribute
       * value change, allows `ionInput` implementations
       * to override the control's value.
       *
       * Used for patterns such as input trimming (removing whitespace),
       * or input masking.
       */
      nativeInput.value = value;
    }
  }

  /**
   * dir is a globally enumerated attribute.
   * As a result, creating these as properties
   * can have unintended side effects. Instead, we
   * listen for attribute changes and inherit them
   * to the inner `<input>` element.
   */
  @Watch('dir')
  onDirChanged(newValue: string) {
    this.inheritedAttributes = {
      ...this.inheritedAttributes,
      dir: newValue,
    };
    forceUpdate(this);
  }

  /**
   * This prevents the native input from emitting the click event.
   * Instead, the click event from the ion-input is emitted.
   */
  @Listen('click', { capture: true })
  onClickCapture(ev: Event) {
    this.clickController?.handleClickCapture(ev);
  }

  /**
   * Safari clears the field when it restores the page from the back/forward cache.
   */
  @Listen('pageshow', { target: 'window' })
  onPageShow(ev: PageTransitionEvent) {
    syncValueOnPageRestore(
      ev,
      this.nativeInput,
      () => this.getValue(),
      (value) => {
        this.value = value;
        this.emitInputChange();
      }
    );
  }

  componentWillLoad() {
    const {
      'aria-labelledby': labelledByIds,
      'aria-describedby': describedByIds,
      ...ariaAttributes
    } = inheritAriaAttributes(this.el);

    this.labelledByIds = labelledByIds;
    this.describedByIds = describedByIds;
    this.inheritedAttributes = {
      ...ariaAttributes,
      ...inheritAttributes(this.el, ['tabindex', 'title', 'data-form-type', 'dir']),
    };

    if (this.labelPlacement === undefined) {
      this.labelPlacement = getIonTheme(this) === 'ionic' ? ionicThemeDefaultLabelPlacement : 'start';
    }
  }

  connectedCallback() {
    const { el } = this;

    this.slotMutationController = createSlotMutationController(el, ['label', 'start', 'end'], () => {
      this.startEndContainerController?.calculateContainerWidths();

      forceUpdate(this);
    });

    this.notchController = createNotchController(
      el,
      () => this.notchSpacerEl,
      () => this.labelSlot
    );

    this.startEndContainerController = createStartEndContainerController(
      el,
      () => this.startContainerEl,
      () => this.endContainerEl,
      () => {
        return Build.isBrowser && getIonTheme(this) === 'md' && this.fill === 'outline';
      }
    );

    this.startEndContainerController.calculateContainerWidths();

    this.clickController = createClickController(el, () => this.nativeInput);

    // Watch for class changes to update validation state
    if (Build.isBrowser && typeof MutationObserver !== 'undefined') {
      this.validationObserver = new MutationObserver(() => {
        const newIsInvalid = checkInvalidState(el);
        if (this.isInvalid !== newIsInvalid) {
          this.isInvalid = newIsInvalid;
          // Force a re-render to update aria-describedby immediately
          forceUpdate(this);
        }
      });

      this.validationObserver.observe(el, {
        attributes: true,
        attributeFilter: ['class'],
      });
    }

    // Always set initial state
    this.isInvalid = checkInvalidState(el);

    this.debounceChanged();
    if (Build.isBrowser) {
      document.dispatchEvent(
        new CustomEvent('ionInputDidLoad', {
          detail: this.el,
        })
      );
    }
  }

  componentDidLoad() {
    this.originalIonInput = this.ionInput;

    /**
     * Set the type on the password toggle in the event that this input's
     * type was set async and does not match the default type for the password toggle.
     * This can happen when the type is bound using a JS framework binding syntax
     * such as [type] in Angular.
     */
    this.onTypeChange();
    this.debounceChanged();

    /**
     * The host is not focusable, so calling `focus()` on it directly would
     * do nothing. It is routed to the native input, passing along any focus
     * options such as `preventScroll`.
     */
    this.el.focus = (options?: FocusOptions) => {
      this.focusNativeInput(options);
    };

    /**
     * Elements referenced by `aria-labelledby` or `aria-describedby` may be
     * added to the page after the input loads. The input renders again on
     * the next frame so it picks them up.
     */
    if (this.labelledByIds !== undefined || this.describedByIds !== undefined) {
      raf(() => forceUpdate(this));
    }
  }

  componentDidRender() {
    this.notchController?.calculateNotchWidth();
    this.startEndContainerController?.calculateContainerWidths();

    /**
     * Every constraint attribute on the native input is current after a
     * render, so its validity reflects all of them.
     */
    syncFormInternals(this.internals, this.getValue(), this.isDisabled, this.nativeInput, this.name);

    this.observeLabelText();
    this.ariaReferenceController.observe([this.labelledByIds, this.describedByIds]);
  }

  /**
   * Observes the current slotted label for text changes. Frameworks and
   * translation libraries often update the label text in place, which the
   * slot mutation controller does not detect. The input re-renders so its
   * `aria-label` matches the visible label.
   */
  private observeLabelText() {
    if (!Build.isBrowser || typeof MutationObserver === 'undefined') {
      return;
    }

    const label = this.labelSlot;
    if (label === this.observedLabel) {
      return;
    }

    this.labelTextObserver?.disconnect();
    this.observedLabel = label;

    if (label === null) {
      return;
    }

    if (!this.labelTextObserver) {
      this.labelTextObserver = new MutationObserver(() => forceUpdate(this));
    }

    this.labelTextObserver.observe(label, { childList: true, subtree: true, characterData: true, attributes: true });

    /**
     * Styles that hide part of a newly slotted label may not be applied when
     * the input first renders. The name is checked again on the next frame.
     */
    raf(() => this.syncLabelName());
  }

  /**
   * Re-renders the input when the `aria-label` on the native input no longer
   * matches the visible text of the slotted label.
   */
  private syncLabelName() {
    const ariaLabel = this.getLabelAttributes()['aria-label'];
    if (ariaLabel !== undefined && this.nativeInput?.getAttribute('aria-label') !== ariaLabel) {
      forceUpdate(this);
    }
  }

  /**
   * Called when the disabled state of the input changes, including when an
   * ancestor fieldset is disabled or enabled.
   */
  formDisabledCallback(disabled: boolean) {
    this.fieldsetDisabled = disabled;
  }

  disconnectedCallback() {
    if (Build.isBrowser) {
      document.dispatchEvent(
        new CustomEvent('ionInputDidUnload', {
          detail: this.el,
        })
      );
    }

    this.clearButtonPressController.destroy();
    this.ariaReferenceController.destroy();

    if (this.clickController) {
      this.clickController.destroy();
      this.clickController = undefined;
    }

    if (this.slotMutationController) {
      this.slotMutationController.destroy();
      this.slotMutationController = undefined;
    }

    if (this.notchController) {
      this.notchController.destroy();
      this.notchController = undefined;
    }

    if (this.startEndContainerController) {
      this.startEndContainerController.destroy();
      this.startEndContainerController = undefined;
    }

    if (this.labelTextObserver) {
      this.labelTextObserver.disconnect();
      this.labelTextObserver = undefined;
      this.observedLabel = undefined;
    }

    // Clean up validation observer to prevent memory leaks
    if (this.validationObserver) {
      this.validationObserver.disconnect();
      this.validationObserver = undefined;
    }
  }

  /**
   * Sets focus on the native `input` in `ion-input`. Use this method instead of the global
   * `input.focus()`.
   *
   * Developers who wish to focus an input when a page enters
   * should call `setFocus()` in the `ionViewDidEnter()` lifecycle method.
   *
   * Developers who wish to focus an input when an overlay is presented
   * should call `setFocus` after `didPresent` has resolved.
   *
   * See [managing focus](/docs/developing/managing-focus) for more information.
   */
  @Method()
  async setFocus() {
    this.focusNativeInput();
  }

  private focusNativeInput(options?: FocusOptions) {
    // An explicit focus request is never the focus a gesture delegated here.
    this.clickController?.cancelFocusRejection();

    this.nativeInput?.focus(options);
  }

  /**
   * Returns the native `<input>` element used under the hood.
   */
  @Method()
  async getInputElement(): Promise<HTMLInputElement> {
    /**
     * If this gets called in certain early lifecycle hooks (ex: Vue onMounted),
     * nativeInput won't be defined yet with the custom elements build, so wait for it to load in.
     */
    if (!this.nativeInput) {
      await new Promise((resolve) => componentOnReady(this.el, resolve));
    }
    return Promise.resolve(this.nativeInput!);
  }

  /**
   * Emits an `ionChange` event.
   *
   * This API should be called for user committed changes.
   * This API should not be used for external value changes.
   */
  private emitValueChange(event?: Event) {
    const { value } = this;
    // Checks for both null and undefined values
    const newValue = value == null ? value : value.toString();
    // Emitting a value change should update the internal state for tracking the focused value
    this.focusedValue = newValue;
    this.ionChange.emit({ value: newValue, event });
  }

  /**
   * Emits an `ionInput` event.
   */
  private emitInputChange(event?: Event) {
    const { value } = this;

    // Checks for both null and undefined values
    const newValue = value == null ? value : value.toString();

    this.ionInput.emit({ value: newValue, event });
  }

  private shouldClearOnEdit() {
    const { type, clearOnEdit } = this;
    return clearOnEdit === undefined ? type === 'password' : clearOnEdit;
  }

  private getValue(): string {
    return typeof this.value === 'number' ? this.value.toString() : (this.value || '').toString();
  }

  /**
   * Called when the form state is restored.
   * Restores the component's value.
   */
  formStateRestoreCallback(value: string) {
    this.value = value;
  }

  /**
   * Called when the form is reset.
   * Resets the component's value.
   */
  formResetCallback() {
    this.value = '';
  }

  /**
   * `true` when the input is disabled directly or through an ancestor
   * fieldset.
   */
  private get isDisabled() {
    return this.disabled || this.fieldsetDisabled;
  }

  private getFill(): string | undefined {
    const theme = getIonTheme(this);
    const { fill } = this;

    if (theme === 'ionic' && fill === undefined) {
      return 'outline';
    }

    return fill;
  }

  private getLabelPlacement() {
    const theme = getIonTheme(this);
    const { el, labelPlacement } = this;

    if (theme === 'ionic' && labelPlacement !== 'stacked' && labelPlacement !== 'floating') {
      printIonWarning(
        `The "${labelPlacement}" label placement is not supported in the ${theme} theme. The default value of "${ionicThemeDefaultLabelPlacement}" will be used instead.`,
        el
      );
      return ionicThemeDefaultLabelPlacement;
    }

    return labelPlacement;
  }

  // TODO(FW-6201): Remove this method when size is supported in ios and md
  private getSize() {
    const theme = getIonTheme(this);
    const { size } = this;
    if (theme !== 'ionic' && (size === 'large' || size === 'xlarge')) {
      printIonWarning(`The "${size}" size is not supported in the ${theme} theme.`);
      // Fallback to medium size, which is the default size for all themes.
      return 'medium';
    }
    return size;
  }

  private getShape() {
    const theme = getIonTheme(this);
    const { shape } = this;
    // TODO(ROU-5475): Remove the check for `soft` when the shape is supported in ios and md.
    if ((theme === 'ios' && shape === 'round') || (theme !== 'ionic' && shape === 'soft')) {
      printIonWarning(`The "${shape}" shape is not supported in the ${theme} theme.`);
      return undefined;
    }

    if (shape !== undefined) {
      return shape;
    }

    // TODO(FW-6229): Update this when the default shape has been decided.
    if (theme !== 'ionic') {
      return undefined;
    }

    // Fallback to round shape, which is the default shape for the ionic theme.
    return 'round';
  }

  private onInput = (ev: InputEvent | Event) => {
    const input = ev.target as HTMLInputElement | null;
    if (input) {
      this.value = input.value || '';
    }
    this.emitInputChange(ev);
  };

  private onChange = (ev: Event) => {
    this.emitValueChange(ev);
  };

  private onBlur = (ev: FocusEvent) => {
    if (!this.hasFocus) {
      return;
    }

    this.hasFocus = false;

    if (this.focusedValue !== this.value) {
      /**
       * Emits the `ionChange` event when the input value
       * is different than the value when the input was focused.
       */
      this.emitValueChange(ev);
    }

    this.didInputClearOnEdit = false;

    this.ionBlur.emit(ev);
  };

  private onFocus = (ev: FocusEvent) => {
    if (this.clickController?.rejectFocus(ev)) {
      return;
    }

    this.hasFocus = true;
    this.focusedValue = this.value;

    this.ionFocus.emit(ev);
  };

  private onKeydown = (ev: KeyboardEvent) => {
    this.checkClearOnEdit(ev);

    /**
     * The native input has no form owner inside the shadow root, so the
     * browser does not submit the form when Enter is pressed. The form is
     * submitted here the same way the browser would submit it.
     */
    if (ev.key === 'Enter' && !ev.isComposing && !ev.defaultPrevented) {
      submitFormImplicitly(this.internals);
    }
  };

  private checkClearOnEdit(ev: KeyboardEvent) {
    if (!this.shouldClearOnEdit()) {
      return;
    }

    /**
     * The following keys do not modify the
     * contents of the input. As a result, pressing
     * them should not edit the input.
     *
     * We can't check to see if the value of the input
     * was changed because we call checkClearOnEdit
     * in a keydown listener, and the key has not yet
     * been added to the input.
     */
    const IGNORED_KEYS = ['Enter', 'Tab', 'Shift', 'Meta', 'Alt', 'Control'];
    const pressedIgnoredKey = IGNORED_KEYS.includes(ev.key);

    /**
     * Clear the input if the control has not been previously cleared during focus.
     * Do not clear if the user hitting enter to submit a form.
     */
    if (!this.didInputClearOnEdit && this.hasValue() && !pressedIgnoredKey) {
      this.value = '';
      this.emitInputChange(ev);
    }

    /**
     * Pressing an IGNORED_KEYS first and
     * then an allowed key will cause the input to not
     * be cleared.
     */
    if (!pressedIgnoredKey) {
      this.didInputClearOnEdit = true;
    }
  }

  private onCompositionStart = () => {
    this.isComposing = true;
  };

  private onCompositionEnd = () => {
    this.isComposing = false;
  };

  private clearTextInput = (ev?: Event) => {
    this.clearButtonPressController.release();

    if (this.clearInput && !this.readonly && !this.isDisabled && ev) {
      ev.preventDefault();
      ev.stopPropagation();
      // Attempt to focus input again after pressing clear button
      this.setFocus();
    }
    this.value = '';
    this.emitInputChange(ev);
  };

  private hasValue(): boolean {
    return this.getValue().length > 0;
  }

  /**
   * Renders the helper text or error text values
   */
  private renderHintText() {
    const { helperText, errorText, helperTextId, errorTextId, isInvalid } = this;

    return [
      <div id={helperTextId} class="helper-text" part="supporting-text helper-text" aria-live="polite">
        {!isInvalid ? helperText : null}
      </div>,
      <div id={errorTextId} class="error-text" part="supporting-text error-text" role="alert">
        {isInvalid ? errorText : null}
      </div>,
    ];
  }

  private getHintTextID(): string | undefined {
    const { isInvalid, helperText, errorText, helperTextId, errorTextId } = this;

    if (isInvalid && errorText) {
      return errorTextId;
    }

    if (helperText) {
      return helperTextId;
    }

    return undefined;
  }

  private renderCounter() {
    const { counter, maxlength, counterFormatter, value } = this;
    if (counter !== true || maxlength === undefined) {
      return;
    }

    return (
      <div class="counter" part="counter">
        {getCounterText(value, maxlength, counterFormatter)}
      </div>
    );
  }

  /**
   * Responsible for rendering helper text,
   * error text, and counter. This element should only
   * be rendered if hint text is set or counter is enabled.
   */
  private renderBottomContent() {
    const { counter, helperText, errorText, maxlength } = this;

    /**
     * undefined and empty string values should
     * be treated as not having helper/error text.
     */
    const hasHintText = !!helperText || !!errorText;
    const hasCounter = counter === true && maxlength !== undefined;
    if (!hasHintText && !hasCounter) {
      return;
    }

    return (
      <div class="input-bottom" part="bottom">
        {this.renderHintText()}
        {this.renderCounter()}
      </div>
    );
  }

  private renderLabel() {
    const { label, labelTextId } = this;

    return (
      <div
        class={{
          'label-text-wrapper': true,
          'label-text-wrapper-hidden': !this.hasLabel,
        }}
        // Prevents Android TalkBack from focusing the label separately.
        // The input remains labelled via aria-labelledby or aria-label (see getLabelAttributes).
        aria-hidden={this.hasLabel ? 'true' : null}
        part="label"
      >
        {label === undefined ? (
          <slot name="label"></slot>
        ) : (
          <div class="label-text" id={labelTextId}>
            {label}
          </div>
        )}
      </div>
    );
  }

  /**
   * Gets any content passed into the `label` slot,
   * not the <slot> definition.
   */
  private get labelSlot() {
    return this.el.querySelector('[slot="label"]');
  }

  /**
   * Returns the attributes that give the native input its accessible name.
   * The visible label is hidden from assistive technology, so the name has
   * to be set on the input directly.
   *
   * The label prop renders inside the shadow root and can be referenced with
   * `aria-labelledby`. A slotted label lives in the light DOM, where an ID
   * reference from inside the shadow root does not resolve, so its visible
   * text is used as the `aria-label` instead. Text hidden with CSS is left
   * out, matching how the label would name the input.
   *
   * An `aria-labelledby` set on the host takes precedence, and names the
   * input with the text it references (see renderAriaReferences). Nothing is
   * returned when `aria-label` is set on the host, since that label is
   * inherited by the native input.
   */
  private getLabelAttributes(): { 'aria-labelledby'?: string; 'aria-label'?: string } {
    if (this.ariaReferenceController.getText(this.labelledByIds) !== '') {
      return { 'aria-labelledby': this.referencedLabelId };
    }

    if (this.inheritedAttributes['aria-label']) {
      return {};
    }

    if (this.label !== undefined) {
      return { 'aria-labelledby': this.labelTextId };
    }

    const slottedLabelText = getVisibleText(this.labelSlot);

    return slottedLabelText ? { 'aria-label': slottedLabelText } : {};
  }

  /**
   * Returns `true` if label content is provided
   * either by a prop or a content. If you want
   * to get the plaintext value of the label use
   * the `labelText` getter instead.
   */
  private get hasLabel() {
    return this.label !== undefined || this.labelSlot !== null;
  }

  private onLabelMouseDown = (ev: MouseEvent) => {
    this.clickController?.handleMouseDown(ev);
  };

  /**
   * Stops clicks on the label text and wrapper padding, since the click the
   * label forwards to the input already represents them.
   */
  private onLabelClick = (ev: MouseEvent) => {
    if (ev.target !== this.nativeInput && getSlottedClickContent(ev, this.el) === null) {
      ev.stopPropagation();
    }
  };

  /**
   * Renders the outline border with a notch for the label.
   */
  private renderOutlineContainer() {
    return (
      <div key="outline" class="input-outline-container">
        <div class="input-outline-start"></div>
        <div
          class={{
            'input-outline-notch': true,
            'input-outline-notch-hidden': !this.hasLabel,
          }}
        >
          <div class="notch-spacer" aria-hidden="true" ref={(el) => (this.notchSpacerEl = el)}>
            {this.label}
          </div>
        </div>
        <div class="input-outline-end"></div>
      </div>
    );
  }

  private renderNativeInput() {
    const {
      isDisabled,
      readonly,
      inputId,
      autocapitalize,
      autocomplete,
      autocorrect,
      autofocus,
      enterkeyhint,
      inputmode,
      min,
      max,
      minlength,
      maxlength,
      multiple,
      name,
      pattern,
      placeholder,
      required,
      spellcheck,
      step,
      type,
      isInvalid,
    } = this;

    return (
      <input
        class="native-input"
        part="native"
        ref={(input) => (this.nativeInput = input)}
        id={inputId}
        disabled={isDisabled}
        autoCapitalize={autocapitalize}
        autoComplete={autocomplete}
        autoCorrect={autocorrect ? 'on' : 'off'}
        autoFocus={autofocus}
        enterKeyHint={enterkeyhint}
        inputMode={inputmode}
        min={min}
        max={max}
        minLength={minlength}
        maxLength={maxlength}
        multiple={multiple}
        name={name}
        pattern={pattern}
        placeholder={placeholder || ''}
        readOnly={readonly}
        required={required}
        spellcheck={spellcheck}
        step={step}
        type={type}
        value={this.getValue()}
        onInput={this.onInput}
        onChange={this.onChange}
        onBlur={this.onBlur}
        onFocus={this.onFocus}
        onKeyDown={this.onKeydown}
        onCompositionstart={this.onCompositionStart}
        onCompositionend={this.onCompositionEnd}
        aria-describedby={
          this.ariaReferenceController.getText(this.describedByIds) !== ''
            ? this.referencedDescriptionId
            : this.getHintTextID()
        }
        aria-invalid={isInvalid ? 'true' : undefined}
        {...this.getLabelAttributes()}
        {...this.inheritedAttributes}
      />
    );
  }

  private renderClearButton() {
    const { clearInput, isDisabled, readonly, isClearButtonPressed } = this;

    if (!clearInput || readonly || isDisabled) {
      return undefined;
    }

    return (
      <button
        aria-label="reset"
        type="button"
        part="clear-button"
        class={{
          'input-clear-icon': true,
          'input-clear-button-pressed': isClearButtonPressed,
        }}
        onPointerDown={this.clearButtonPressController.onPointerDown}
        onPointerCancel={this.clearButtonPressController.release}
        onClick={this.clearTextInput}
      >
        <ion-icon aria-hidden="true" icon={this.inputClearIcon}></ion-icon>
      </button>
    );
  }

  private renderStartContainer() {
    return (
      <div key="start" class="input-start" part="start" ref={(el) => (this.startContainerEl = el)}>
        <slot name="start"></slot>
      </div>
    );
  }

  private renderEndContainer() {
    return (
      <div key="end" class="input-end" part="end" ref={(el) => (this.endContainerEl = el)}>
        {this.renderClearButton()}
        <slot name="end"></slot>
      </div>
    );
  }

  /**
   * Every theme renders the same label and control structure, aside from the md
   * outline container below. The label is nested alongside the input so the ios
   * and md floating label can escape the control and clear the start and end
   * slots. The ionic theme lifts it above the field with grid instead.
   */
  private renderField() {
    const hasOutlineFill = getIonTheme(this) === 'md' && this.getFill() === 'outline';

    return [
      hasOutlineFill && this.renderOutlineContainer(),
      this.renderStartContainer(),
      <div key="control" class="input-control" part="control">
        {this.renderLabel()}
        <div class="native-wrapper" part="container">
          {this.renderNativeInput()}
        </div>
      </div>,
      this.renderEndContainer(),
    ];
  }

  /**
   * Get the icon to use for the clear icon.
   * If an icon is set on the component, use that.
   * Otherwise, use the icon set in the config.
   * If no icon is set in the config, use the default icon.
   *
   * @internal
   */
  get inputClearIcon(): string {
    // Return the icon if it is explicitly set
    if (this.clearInputIcon != null) {
      return this.clearInputIcon;
    }

    // Determine the theme and map to the default icon
    const theme = getIonTheme(this);
    const defaultIcon = theme === 'ios' ? closeCircle : closeSharp;

    return config.get('inputClearIcon', defaultIcon);
  }

  /**
   * Renders the text referenced by the `aria-labelledby` and
   * `aria-describedby` set on the host, so the native input can reference it
   * from inside the shadow root. The elements are hidden, since hidden
   * elements still provide their text when referenced by ID.
   */
  private renderAriaReferences() {
    const { ariaReferenceController, labelledByIds, describedByIds, referencedLabelId, referencedDescriptionId } = this;
    const labelText = ariaReferenceController.getText(labelledByIds);
    const descriptionText = ariaReferenceController.getText(describedByIds);

    return [
      labelText !== '' && (
        <span id={referencedLabelId} hidden>
          {labelText}
        </span>
      ),
      descriptionText !== '' && (
        <span id={referencedDescriptionId} hidden>
          {descriptionText}
        </span>
      ),
    ];
  }

  render() {
    const { isDisabled, readonly, inputId, hasFocus, color } = this;
    const theme = getIonTheme(this);
    const fill = this.getFill();
    const size = this.getSize();
    const shape = this.getShape();
    const inItem = hostContext('ion-item', this.el);
    const shouldRenderHighlight = theme === 'md' && fill !== 'outline' && !inItem;
    const labelPlacement = this.getLabelPlacement();

    const hasValue = this.hasValue();

    /**
     * If the label is stacked, it should always sit above the input.
     * For floating labels, the label should move above the input if
     * the input has a value or is focused.
     */
    const labelShouldFloat = labelPlacement === 'stacked' || (labelPlacement === 'floating' && (hasValue || hasFocus));

    return (
      <Host
        class={createColorClasses(color, {
          [theme]: true,
          'has-value': hasValue,
          'has-focus': hasFocus,
          'label-floating': labelShouldFloat,
          [`input-fill-${fill}`]: fill !== undefined,
          [`input-shape-${shape}`]: shape !== undefined,
          [`input-size-${size}`]: true,
          [`input-label-placement-${labelPlacement}`]: true,
          'in-item': inItem,
          'in-item-color': hostContext('ion-item.ion-color', this.el),
          'input-disabled': isDisabled,
          'input-readonly': readonly,
        })}
      >
        {/**
         * htmlFor is needed so that clicking the label always focuses
         * the input. Otherwise, if the start slot has something
         * interactable, clicking the label would focus that instead
         * since it comes before the input in the DOM.
         */}
        <label
          class="input-wrapper"
          htmlFor={inputId}
          onMouseDown={this.onLabelMouseDown}
          onClick={this.onLabelClick}
          part="wrapper"
        >
          {this.renderField()}
          {shouldRenderHighlight && <div class="input-highlight"></div>}
        </label>
        {this.renderBottomContent()}
        {this.renderAriaReferences()}
      </Host>
    );
  }
}

let inputIds = 0;
const ionicThemeDefaultLabelPlacement = 'stacked';
