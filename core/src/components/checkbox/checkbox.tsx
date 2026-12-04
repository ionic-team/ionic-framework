import type { ComponentInterface, EventEmitter } from '@stencil/core';
import { Build, Component, Element, Event, Host, Listen, Method, Prop, State, forceUpdate, h } from '@stencil/core';
import { checkInvalidState, createItemMultipleInputsObserver } from '@utils/forms';
import type { Attributes } from '@utils/helpers';
import { inheritAriaAttributes, raf, renderHiddenInput } from '@utils/helpers';
import { createColorClasses, hostContext } from '@utils/theme';

import { config } from '../../global/config';
import { getIonTheme } from '../../global/ionic-global';
import type { Color, Theme } from '../../interface';

import type { CheckboxChangeEventDetail } from './checkbox-interface';

/**
 * Slotted label content that handles its own click, so clicking it
 * should not toggle the checkbox.
 */
const INTERACTIVE_LABEL_CONTENT =
  'a[href], button, details, embed, iframe, select, textarea, input:not([type="hidden"]), audio[controls], video[controls], [contenteditable]:not([contenteditable="false"]), .ion-activatable';

/**
 * @virtualProp {"ios" | "md"} mode - The mode determines the platform behaviors of the component.
 * @virtualProp {"ios" | "md" | "ionic"} theme - The theme determines the visual appearance of the component.
 *
 * @slot - The label text to associate with the checkbox. Use the "labelPlacement" property to control where the label is placed relative to the checkbox.
 *
 * @part container - The container for the checkbox mark.
 * @part label - The label text describing the checkbox.
 * @part icon - The icon that displays the checked or indeterminate mark.
 * @part mark - The mark used to indicate the checked or indeterminate state. Only applies when no icon is set in the config.
 * @part supporting-text - Supporting text displayed beneath the checkbox label.
 * @part helper-text - Supporting text displayed beneath the checkbox label when the checkbox is valid.
 * @part error-text - Supporting text displayed beneath the checkbox label when the checkbox is invalid and touched.
 */
@Component({
  tag: 'ion-checkbox',
  styleUrls: {
    ios: 'checkbox.ios.scss',
    md: 'checkbox.md.scss',
    ionic: 'checkbox.ionic.scss',
  },
  shadow: true,
})
export class Checkbox implements ComponentInterface {
  private inputId = `ion-cb-${checkboxIds++}`;
  private inputLabelId = `${this.inputId}-lbl`;
  private helperTextId = `${this.inputId}-helper-text`;
  private errorTextId = `${this.inputId}-error-text`;
  private inheritedAttributes: Attributes = {};
  private validationObserver?: MutationObserver;
  private itemFocusObserver?: MutationObserver;
  private nativeInput?: HTMLInputElement;

  /**
   * Set when a click starts on the slotted label content, and cleared when
   * that click reaches the label text wrapper. If it is still set when the
   * label forwards its click to the native input, the slotted content either
   * handled the click itself or stopped its propagation, so the checkbox
   * must not toggle.
   */
  private skipLabelActivation = false;

  @Element() el!: HTMLIonCheckboxElement;

  /**
   * The color to use from your application's color palette.
   * Default options are: `"primary"`, `"secondary"`, `"tertiary"`, `"success"`, `"warning"`, `"danger"`, `"light"`, `"medium"`, and `"dark"`.
   * For more information on colors, see [theming](/docs/theming/basics).
   */
  @Prop({ reflect: true }) color?: Color;

  /**
   * The name of the control, which is submitted with the form data.
   */
  @Prop() name: string = this.inputId;

  /**
   * If `true`, the checkbox is selected.
   */
  @Prop({ mutable: true }) checked = false;

  /**
   * If `true`, the checkbox will visually appear as indeterminate.
   */
  @Prop({ mutable: true }) indeterminate = false;

  /**
   * If `true`, the user cannot interact with the checkbox.
   */
  @Prop() disabled = false;

  /**
   * Text that is placed under the checkbox label and displayed when an error is detected.
   */
  @Prop() errorText?: string;

  /**
   * Text that is placed under the checkbox label and displayed when no error is detected.
   */
  @Prop() helperText?: string;

  /**
   * The value of the checkbox does not mean if it's checked or not, use the `checked`
   * property for that.
   *
   * The value of a checkbox is analogous to the value of an `<input type="checkbox">`,
   * it's only used when the checkbox participates in a native `<form>`.
   */
  @Prop() value: any | null = 'on';

  /**
   * Where to place the label relative to the checkbox.
   * `"start"`: The label will appear to the left of the checkbox in LTR and to the right in RTL.
   * `"end"`: The label will appear to the right of the checkbox in LTR and to the left in RTL.
   * `"fixed"`: The label has the same behavior as `"start"` except it also has a fixed width. Long text will be truncated with ellipses ("...").
   * `"stacked"`: The label will appear above the checkbox regardless of the direction. The alignment of the label can be controlled with the `alignment` property.
   */
  @Prop() labelPlacement: 'start' | 'end' | 'fixed' | 'stacked' = 'start';

  /**
   * How to pack the label and checkbox within a line.
   * `"start"`: The label and checkbox will appear on the left in LTR and
   * on the right in RTL.
   * `"end"`: The label and checkbox will appear on the right in LTR and
   * on the left in RTL.
   * `"space-between"`: The label and checkbox will appear on opposite
   * ends of the line with space between the two elements.
   * Setting this property will change the checkbox `display` to `block`.
   */
  @Prop() justify?: 'start' | 'end' | 'space-between';

  /**
   * How to control the alignment of the checkbox and label on the cross axis.
   * `"start"`: The label and control will appear on the left of the cross axis in LTR, and on the right side in RTL.
   * `"center"`: The label and control will appear at the center of the cross axis in both LTR and RTL.
   * Setting this property will change the checkbox `display` to `block`.
   */
  @Prop() alignment?: 'start' | 'center';

  /**
   * If true, screen readers will announce it as a required field. This property
   * works only for accessibility purposes, it will not prevent the form from
   * submitting if the value is invalid.
   */
  @Prop() required = false;

  /**
   * Set to `"soft"` for a checkbox with more rounded corners. Only available when the theme is `"ionic"`.
   */
  @Prop() shape?: 'soft' | 'rectangular' = 'soft';

  /**
   * Set to `"small"` for a checkbox with less height and padding.
   */
  @Prop() size?: 'small';

  /**
   * Track validation state for proper aria-live announcements.
   */
  @State() isInvalid = false;

  @State() private hasLabelContent = false;

  @State() private hintTextId?: string;

  /**
   * Emitted when the checked property has changed
   * as a result of a user action such as a click.
   * This event will not emit when programmatically
   * setting the `checked` property.
   */
  @Event() ionChange!: EventEmitter<CheckboxChangeEventDetail>;

  /**
   * Emitted when the checkbox has focus.
   */
  @Event() ionFocus!: EventEmitter<void>;

  /**
   * Emitted when the checkbox loses focus.
   */
  @Event() ionBlur!: EventEmitter<void>;

  connectedCallback() {
    const { el } = this;

    if (Build.isBrowser && typeof MutationObserver !== 'undefined') {
      this.validationObserver = new MutationObserver((mutations) => {
        // Watch for label content changes
        if (mutations.some((mutation) => mutation.type === 'characterData' || mutation.type === 'childList')) {
          this.hasLabelContent = this.el.textContent !== '';
        }
        // Watch for class changes to update validation state.
        if (mutations.some((mutation) => mutation.type === 'attributes' && mutation.target === el)) {
          const newIsInvalid = checkInvalidState(el);
          if (this.isInvalid !== newIsInvalid) {
            this.isInvalid = newIsInvalid;
            /**
             * Screen readers tend to announce changes
             * to `aria-describedby` when the attribute
             * is changed during a blur event for a
             * native form control.
             * However, the announcement can be spotty
             * when using a non-native form control
             * and `forceUpdate()`.
             * This is due to `forceUpdate()` internally
             * rescheduling the DOM update to a lower
             * priority queue regardless if it's called
             * inside a Promise or not, thus causing
             * the screen reader to potentially miss the
             * change.
             * By using a State variable inside a Promise,
             * it guarantees a re-render immediately at
             * a higher priority.
             */
            Promise.resolve().then(() => {
              this.hintTextId = this.getHintTextId();
            });
          }
        }
      });

      this.validationObserver.observe(el, {
        attributes: true,
        attributeFilter: ['class'],
        characterData: true,
        childList: true,
        subtree: true,
      });
    }

    // Always set initial state
    this.isInvalid = checkInvalidState(el);
    this.hasLabelContent = this.el.textContent !== '';

    this.itemFocusObserver = createItemMultipleInputsObserver(el, () => forceUpdate(this));
  }

  componentWillLoad() {
    this.inheritedAttributes = {
      ...inheritAriaAttributes(this.el),
    };

    this.hintTextId = this.getHintTextId();
  }

  disconnectedCallback() {
    if (this.validationObserver) {
      this.validationObserver.disconnect();
      this.validationObserver = undefined;
    }
    if (this.itemFocusObserver) {
      this.itemFocusObserver.disconnect();
      this.itemFocusObserver = undefined;
    }
  }

  /** @internal */
  @Method()
  async setFocus() {
    this.el.focus();
  }

  /**
   * Sets the checked property and emits
   * the ionChange event. Use this to update the
   * checked state in response to user-generated
   * actions such as a click.
   */
  private setChecked = (state: boolean) => {
    const isChecked = (this.checked = state);
    this.ionChange.emit({
      checked: isChecked,
      value: this.value,
    });
  };

  private toggleChecked = (ev: Event) => {
    ev.preventDefault();

    this.setChecked(!this.checked);
    this.indeterminate = false;
  };

  private onFocus = () => {
    this.ionFocus.emit();
  };

  private onBlur = () => {
    this.ionBlur.emit();
  };

  private onKeyDown = (ev: KeyboardEvent) => {
    if (ev.key === ' ') {
      ev.preventDefault();
      if (!this.disabled) {
        this.toggleChecked(ev);
      }
    }
  };

  private onClick = (ev: MouseEvent) => {
    if (this.disabled) {
      return;
    }

    this.toggleChecked(ev);
  };

  /**
   * Prevents toggling the checkbox when slotted label content handles its
   * own click: either it is interactive content, such as a button or link,
   * or its click handler stops propagation, such as an icon that opens a
   * help popover.
   *
   * Clicking anything inside of the `<label>` causes the browser to forward
   * a second click to the native input once the first click finishes
   * dispatching. Stopping propagation of the first click does not cancel
   * that forwarded click, so it is cancelled here instead.
   */
  @Listen('click', { capture: true })
  onClickCapture(ev: MouseEvent) {
    if (ev.composedPath()[0] === this.nativeInput) {
      if (this.skipLabelActivation) {
        this.skipLabelActivation = false;
        // Prevent the native input from toggling and the host from emitting the click.
        ev.preventDefault();
        ev.stopPropagation();
      }
      return;
    }

    this.skipLabelActivation = false;

    /**
     * The target is retargeted to the host's tree, so a click inside the
     * checkbox's own shadow root targets the host, while a click inside
     * the shadow root of slotted content, such as an ion-icon, targets
     * that content.
     */
    const { el } = this;
    const target = ev.target as Element;
    if (target !== el && el.contains(target)) {
      this.skipLabelActivation = true;

      // The flag only needs to survive until the forwarded click, which is
      // dispatched synchronously. Clear it in case the browser never forwards.
      raf(() => (this.skipLabelActivation = false));
    }
  }

  /**
   * Stops propagation when the display label is clicked,
   * otherwise, two clicks will be triggered.
   */
  private onDivLabelClick = (ev: MouseEvent) => {
    ev.stopPropagation();

    if (!this.skipLabelActivation) {
      return;
    }

    const interactive = (ev.target as Element).closest(INTERACTIVE_LABEL_CONTENT);

    /**
     * The click reached the label text without being stopped, so the
     * checkbox should toggle unless it started on interactive content.
     * Chromium and Firefox already skip label activation for interactive
     * content, but WebKit does not.
     */
    if (interactive === null || !this.el.contains(interactive)) {
      this.skipLabelActivation = false;
    }
  };

  /**
   * Get the icon to use for the checked icon.
   * Use the icon set in the config.
   */
  get checkboxCheckedIcon(): string | undefined {
    return config.get('checkboxCheckedIcon');
  }

  /**
   * Get the icon to use for the indeterminate icon.
   * Use the icon set in the config.
   */
  get checkboxIndeterminateIcon(): string | undefined {
    return config.get('checkboxIndeterminateIcon');
  }

  private getHintTextId(): string | undefined {
    const { helperText, errorText, helperTextId, errorTextId, isInvalid } = this;

    if (isInvalid && errorText) {
      return errorTextId;
    }

    if (helperText) {
      return helperTextId;
    }

    return undefined;
  }

  /**
   * Responsible for rendering helper text and error text.
   * This element should only be rendered if hint text is set.
   */
  private renderHintText() {
    const { helperText, errorText, helperTextId, errorTextId, isInvalid } = this;

    /**
     * undefined and empty string values should
     * be treated as not having helper/error text.
     */
    const hasHintText = !!helperText || !!errorText;
    if (!hasHintText) {
      return;
    }

    return (
      <div class="checkbox-bottom">
        <div id={helperTextId} class="helper-text" part="supporting-text helper-text" aria-live="polite">
          {!isInvalid ? helperText : null}
        </div>
        <div id={errorTextId} class="error-text" part="supporting-text error-text" role="alert">
          {isInvalid ? errorText : null}
        </div>
      </div>
    );
  }

  render() {
    const {
      color,
      checkboxCheckedIcon,
      checkboxIndeterminateIcon,
      checked,
      disabled,
      el,
      getSVGPath,
      indeterminate,
      inheritedAttributes,
      inputId,
      justify,
      labelPlacement,
      name,
      value,
      alignment,
      required,
      shape,
      size,
    } = this;
    const theme = getIonTheme(this);
    const markIcon = indeterminate ? checkboxIndeterminateIcon : checkboxCheckedIcon;
    const path = getSVGPath(theme, indeterminate);
    const inItem = hostContext('ion-item', el);
    const inMultipleInputsItem = hostContext('ion-item.item-multiple-inputs', el);

    renderHiddenInput(true, el, name, checked ? value : '', disabled);

    // The host element must have a checkbox role to ensure proper VoiceOver
    // support in Safari for accessibility.
    return (
      <Host
        role="checkbox"
        aria-checked={indeterminate ? 'mixed' : `${checked}`}
        aria-describedby={this.hintTextId}
        aria-invalid={this.isInvalid ? 'true' : undefined}
        aria-labelledby={this.hasLabelContent ? this.inputLabelId : null}
        aria-label={inheritedAttributes['aria-label'] || null}
        aria-disabled={disabled ? 'true' : null}
        aria-required={required ? 'true' : undefined}
        tabindex={disabled ? undefined : 0}
        onKeyDown={this.onKeyDown}
        onFocus={this.onFocus}
        onBlur={this.onBlur}
        onClick={this.onClick}
        class={createColorClasses(color, {
          [theme]: true,
          'in-item': inItem,
          'checkbox-checked': checked,
          'checkbox-disabled': disabled,
          'checkbox-indeterminate': indeterminate,
          interactive: true,
          // A single-input item has the input cover and draws the indicator itself.
          // A multi-input item has no cover, so each control draws its own.
          'ion-focusable': !inItem || inMultipleInputsItem,
          [`checkbox-justify-${justify}`]: justify !== undefined,
          [`checkbox-alignment-${alignment}`]: alignment !== undefined,
          [`checkbox-label-placement-${labelPlacement}`]: true,
          [`checkbox-size-${size}`]: size !== undefined,
          [`checkbox-shape-${shape}`]: true,
        })}
      >
        <label class="checkbox-wrapper" htmlFor={inputId}>
          {/*
            The native control must be rendered
            before the visible label text due to https://bugs.webkit.org/show_bug.cgi?id=251951
          */}
          <input
            type="checkbox"
            checked={checked ? true : undefined}
            disabled={disabled}
            id={inputId}
            onChange={this.toggleChecked}
            ref={(nativeEl) => (this.nativeInput = nativeEl)}
            required={required}
            {...inheritedAttributes}
          />
          <div
            class={{
              'label-text-wrapper': true,
              'label-text-wrapper-hidden': !this.hasLabelContent,
            }}
            part="label"
            id={this.inputLabelId}
            onClick={this.onDivLabelClick}
          >
            <slot></slot>
            {this.renderHintText()}
          </div>
          <div class="native-wrapper" part="container">
            {/*
              If no icon is set in the config, the theme draws its own mark with
              an inline SVG path so that it can be animated and sized with the
              checkmark CSS properties. An icon set in the config renders inside
              of the ion-icon instead, so the default checkmark svg is omitted
              to prevent it from appearing while the icon loads. The key forces
              a new element whenever the mark switches between the two, because
              ion-icon keeps the content it last resolved even after its icon is
              removed.
            */}
            <ion-icon
              key={markIcon ? 'config-icon' : 'theme-mark'}
              class="checkbox-icon"
              icon={markIcon}
              part="icon"
              aria-hidden="true"
            >
              {!markIcon && <svg viewBox="0 0 24 24">{path}</svg>}
            </ion-icon>
          </div>
        </label>
      </Host>
    );
  }

  private getSVGPath(theme: Theme, indeterminate: boolean): HTMLElement {
    let path = indeterminate ? (
      <path d="M6 12L18 12" part="mark" />
    ) : (
      <path d="M5.9,12.5l3.8,3.8l8.8-8.8" part="mark" />
    );

    if (theme === 'md' || theme === 'ionic') {
      path = indeterminate ? (
        <path d="M2 12H22" part="mark" />
      ) : (
        <path d="M1.73,12.91 8.1,19.28 22.79,4.59" part="mark" />
      );
    }

    return path;
  }
}

let checkboxIds = 0;
