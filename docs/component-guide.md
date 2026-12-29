# Ionic Component Implementation Guide

- [Button States](#button-states)
  * [Component Structure](#component-structure)
  * [Disabled](#disabled)
  * [Focused](#focused)
  * [Hover](#hover)
  * [Activated](#activated)
  * [Ripple Effect](#ripple-effect)
  * [Example Components](#example-components)
  * [References](#references)
- [Accessibility](#accessibility)
  * [Checkbox](#checkbox)
  * [Switch](#switch)
  * [Accordion](#accordion)
- [Overlay Focus Trap](#overlay-focus-trap)
- [Rendering Anchor or Button](#rendering-anchor-or-button)
  * [Example Components](#example-components-4)
  * [Component Structure](#component-structure-1)
- [Converting Scoped to Shadow](#converting-scoped-to-shadow)
- [Sass Variables](#sass-variables)
- [CSS Shadow Parts](#css-shadow-parts)
- [Icons](#icons)
  * [Styling](#styling)
  * [Global Config](#global-config)
- [RTL](#rtl)
- [Themes vs. Modes](#themes-vs-modes)
- [Adding New Components with Native Input Support](#adding-new-components-with-native-input-support)
  * [Angular Integration](#angular-integration)
  * [Angular Tests](#angular-tests)
  * [Vue Integration](#vue-integration)
  * [Vue Tests](#vue-tests)
  * [React Integration](#react-integration)
  * [React Tests](#react-tests)
  * [Interface Exports](#interface-exports)

## Button States

Any component that renders a button should have the following states: [`disabled`](#disabled), [`focused`](#focused), [`hover`](#hover), [`activated`](#activated). It should also have a [Ripple Effect](#ripple-effect) component added for Material Design.

### Component Structure

#### JavaScript

A component that renders a native button should use the following structure:

```jsx
<Host>
  <button class="button-native">
    <span class="button-inner">
      <slot></slot>
    </span>
  </button>
</Host>
```

Any other attributes and classes that are included are irrelevant to the button states, but it's important that this structure is followed and the classes above exist. In some cases they may be named something else that makes more sense, such as in item.


#### CSS

A mixin called `button-state()` has been added to make it easier to setup the states in each component.

```scss
@mixin button-state() {
  @include position(0, 0, 0, 0);

  position: absolute;

  content: "";

  opacity: 0;
}
```

The following styles should be set for the CSS to work properly. Note that the `button-state()` mixin is included in the `::after` pseudo element of the native button.

```scss
.button-native {
  /**
   * All other CSS in this selector is irrelevant to button states
   * but the following are required styles
   */

  position: relative;

  overflow: hidden;
}

.button-native::after {
  @include button-state();
}

.button-inner {
  /**
   * All other CSS in this selector is irrelevant to button states
   * but the following are required styles
   */

  position: relative;

  z-index: 1;
}
```


### Disabled

The disabled state should be set via prop on all components that render a native button. Setting a disabled state will change the opacity or color of the button and remove click events from firing.

#### JavaScript

The `disabled` property should be set on the component:

```jsx
/**
  * If `true`, the user cannot interact with the button.
  */
@Prop({ reflectToAttr: true }) disabled = false;
```

Then, the render function should add the [`aria-disabled`](https://www.w3.org/WAI/PF/aria/states_and_properties#aria-disabled) role to the host, a class that is the element tag name followed by `disabled`, and pass the `disabled` attribute to the native button:

```jsx
render() {
  const { disabled } = this;

  return (
    <Host
      aria-disabled={disabled ? 'true' : null}
      class={{
        'button-disabled': disabled
      }}
    >
      <button disabled={disabled}>
        <slot></slot>
      </button>
    </Host>
  );
}
```

> [!NOTE]
> If the class being added was for `ion-back-button` it would be `back-button-disabled`.

#### CSS

The following CSS _at the bare minimum_ should be added for the disabled class, but it should be styled to match the spec:

```css
:host(.button-disabled) {
  cursor: default;
  opacity: .5;
  pointer-events: none;
}
```

#### User Customization

TODO


### Focused

The focused state should be enabled for elements with actions when tabbed to via the keyboard. This will only work inside of an `ion-app`. It usually changes the opacity or background of an element.

> [!WARNING]
> Do not use `:focus` because that will cause the focus to apply even when an element is tapped (because the element is now focused). Instead, we only want the focus state to be shown when it makes sense which is what the `.ion-focusable` utility mentioned below does. Form controls that must show their focus styling on tap as well use `has-focus` instead; see [When to use `has-focus` instead of `.ion-focusable`](#when-to-use-has-focus-instead-of-ion-focusable).

> [!IMPORTANT]
> Make sure the component has the correct [component structure](#component-structure) before continuing.

#### JavaScript

The `ion-focusable` class needs to be set on an element that can be focused:

```jsx
render() {
  return (
    <Host class="ion-focusable">
      <slot></slot>
    </Host>
  );
}
```

Once that is done, the element will get the `ion-focused` class added when the element is tabbed to.

#### CSS

Components should be written to include the following focused variables for styling:

```css
 /**
   * @prop --color-focused: Color of the button when tabbed to with the keyboard
   * @prop --background-focused: Background of the button when tabbed to with the keyboard
   * @prop --background-focused-opacity: Opacity of the background when tabbed to with the keyboard
   */
```

Style the `ion-focused` class based on the spec for that element:

```scss
:host(.ion-focused) .button-native {
  color: var(--color-focused);

  &::after {
    background: var(--background-focused);

    opacity: var(--background-focused-opacity);
  }
}
```

> [!IMPORTANT]
> Order matters! Focused should be **before** the activated and hover states.


#### User Customization

Setting the focused state on the `::after` pseudo-element allows the user to customize the focused state without knowing what the default opacity is set at. A user can customize in the following ways to have a solid red background on focus, or they can leave out `--background-focused-opacity` and the button will use the default focus opacity to match the spec.

```css
ion-button {
  --background-focused: red;
  --background-focused-opacity: 1;
}
```

#### When to use `.ion-focusable` versus `:focus-visible`

The [`:focus-visible`](https://developer.mozilla.org/en-US/docs/Web/CSS/:focus-visible) pseudo-class mostly does the same thing as our JavaScript-driven utility. However, it does not work well with Shadow DOM components as the element that receives focus is typically inside of the Shadow DOM, but we usually want to set the `:focus-visible` state on the host so we can style other parts of the component.

Using other combinations such as `:has(:focus-visible)` does not work because `:has` does not pierce the Shadow DOM (as that would leak implementation details about the Shadow DOM contents). `:focus-within` does work with the Shadow DOM, but that has the same problem as `:focus` that was mentioned before. Unfortunately, a [`:focus-visible-within` pseudo-class does not exist yet](https://github.com/WICG/focus-visible/issues/151).

The `.ion-focusable` class should be used when you want to style Element A based on the state of Element B. For example, the Button component styles the host of the component (Element A) when the native `button` inside the Shadow DOM (Element B) has focus.

On the other hand, the `:focus-visible` pseudo-class can be used when you want to style the element based on its own state. For example, we could use `:focus-visible` to style the clear icon on Input when the icon itself is focused.

#### When to use `has-focus` instead of `.ion-focusable`

Some form controls do not rely on `.ion-focusable`. Instead, they track the focus of their native control themselves and set a `has-focus` class on the host from the native control's `focus` and `blur` events:

```jsx
@State() hasFocus = false;

render() {
  return (
    <Host class={{ 'has-focus': this.hasFocus }}>
      <input onFocus={() => (this.hasFocus = true)} onBlur={() => (this.hasFocus = false)} />
    </Host>
  );
}
```

```scss
:host(.has-focus) .input-highlight {
  transform: scale(1);
}
```

`ion-input`, `ion-textarea`, `ion-input-otp`, and `ion-select` follow this pattern, and `ion-searchbar` does the same with a `searchbar-has-focus` class. Choose `has-focus` over `.ion-focusable` when the focus styling must show no matter how the control was focused: `ion-focused` is only added on keyboard focus, so a floating label, highlight line, or focus border driven by it would not react to a click or tap. Keep `.ion-focusable` for buttons and other actionable elements, where the focus state is a keyboard-only indicator.

> [!WARNING]
> Do not add `.ion-focusable` to a component that sets `has-focus`. Other code would start matching the class, so removing it later becomes a breaking change.

> [!IMPORTANT]
> Code that finds focusable elements by matching `.ion-focusable` will not find a component that only sets `has-focus`. When adding one, check the selectors that match these components by tag and add its tag where it applies: the overlay focus trap's `focusableQueryString`, the click controller, `INTERACTIVE_SLOTTED_CONTENT` in `ion-select`, and `ion-item`'s `isFocusable()`, `getFirstInteractive()` and `totalNestedInputs()`. `isFocusable()` only needs it when, like `ion-select`, the component draws no focus indicator of its own inside an item. Also reflect its `disabled` property, because `focusableQueryString` and `getFirstInteractive()` skip disabled controls by the `disabled` attribute.

### Hover

The [hover state](https://developer.mozilla.org/en-US/docs/Web/CSS/:hover) happens when a user moves their cursor on top of an element without pressing on it. It should not happen on mobile, only on desktop devices that support hover.

> [!NOTE]
> Some Android devices [incorrectly report their inputs](https://issues.chromium.org/issues/40855702) which can result in certain devices receiving hover events when they should not.

> [!IMPORTANT]
> Make sure the component has the correct [component structure](#component-structure) before continuing.

#### CSS

Components should be written to include the following hover variables for styling:

```css
 /**
   * @prop --color-hover: Color of the button on hover
   * @prop --background-hover: Background of the button on hover
   * @prop --background-hover-opacity: Opacity of the background on hover
   */
```

Style the `:hover` based on the spec for that element:

```scss
@media (any-hover: hover) {
  :host(:hover) .button-native {
    color: var(--color-hover);

    &::after {
      background: var(--background-hover);

      opacity: var(--background-hover-opacity);
    }
  }
}
```

> [!IMPORTANT]
> Order matters! Hover should be **before** the activated state.


#### User Customization

Setting the hover state on the `::after` pseudo-element allows the user to customize the hover state without knowing what the default opacity is set at. A user can customize in the following ways to have a solid red background on hover, or they can leave out `--background-hover-opacity` and the button will use the default hover opacity to match the spec.

```css
ion-button {
  --background-hover: red;
  --background-hover-opacity: 1;
}
```


### Activated

The activated state should be enabled for elements with actions on "press". It usually changes the opacity or background of an element.

> [!WARNING]
>`:active` should not be used here as it is not received on mobile Safari unless the element has a `touchstart` listener (which we don't necessarily want to have to add to every element). From [Safari Web Content Guide](https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/AdjustingtheTextSize/AdjustingtheTextSize.html):
>
>> On iOS, mouse events are sent so quickly that the down or active state is never received. Therefore, the `:active` pseudo state is triggered only when there is a touch event set on the HTML element

> [!IMPORTANT]
> Make sure the component has the correct [component structure](#component-structure) before continuing.

#### JavaScript

The `ion-activatable` class needs to be set on an element that can be activated:

```jsx
render() {
  return (
    <Host class="ion-activatable">
      <slot></slot>
    </Host>
  );
}
```

Once that is done, the element will get the `ion-activated` class added on press after a small delay. This delay exists so that the active state does not show up when an activatable element is tapped while scrolling.

In addition to setting that class, `ion-activatable-instant` can be set in order to have an instant press with no delay:

```jsx
<Host class="ion-activatable ion-activatable-instant">
```

#### CSS

```css
 /**
   * @prop --color-activated: Color of the button when pressed
   * @prop --background-activated: Background of the button when pressed
   * @prop --background-activated-opacity: Opacity of the background when pressed
   */
```

Style the `ion-activated` class based on the spec for that element:

```scss
:host(.ion-activated) .button-native {
  color: var(--color-activated);

  &::after {
    background: var(--background-activated);

    opacity: var(--background-activated-opacity);
  }
}
```

> [!IMPORTANT]
> Order matters! Activated should be **after** the focused & hover states.

#### User Customization

Setting the activated state on the `::after` pseudo-element allows the user to customize the activated state without knowing what the default opacity is set at. A user can customize in the following ways to have a solid red background on press, or they can leave out `--background-activated-opacity` and the button will use the default activated opacity to match the spec.

```css
ion-button {
  --background-activated: red;
  --background-activated-opacity: 1;
}
```


### Ripple Effect

The ripple effect should be added to elements for Material Design. It *requires* the `ion-activatable` class to be set on the parent element to work, and relative positioning on the parent.

```jsx
 render() {
  const theme = getIonTheme(this);

return (
  <Host
    class={{
      'ion-activatable': true,
    }}
  >
    <button>
      <slot></slot>
      {theme === 'md' && <ion-ripple-effect></ion-ripple-effect>}
    </button>
  </Host>
);
```

The ripple effect can also accept a different `type`. By default it is `"bounded"` which will expand the ripple effect from the click position outwards. To add a ripple effect that always starts in the center of the element and expands in a circle, set the type to `"unbounded"`. An unbounded ripple will exceed the container, so add `overflow: hidden` to the parent to prevent this.

Make sure to style the ripple effect for that component to accept a color:

```css
ion-ripple-effect {
  color: var(--ripple-color);
}
```


### Example Components

- [ion-button](https://github.com/ionic-team/ionic-framework/tree/main/core/src/components/button)
- [ion-back-button](https://github.com/ionic-team/ionic-framework/tree/main/core/src/components/back-button)
- [ion-menu-button](https://github.com/ionic-team/ionic-framework/tree/main/core/src/components/menu-button)

### References

- [Material Design States](https://material.io/design/interaction/states.html)
- [iOS Buttons](https://developer.apple.com/design/human-interface-guidelines/ios/controls/buttons/)


## Accessibility

### Checkbox

#### Example Components

- [ion-checkbox](https://github.com/ionic-team/ionic-framework/tree/main/core/src/components/checkbox)

#### VoiceOver

In order for VoiceOver to work properly with a checkbox component there must be a native `input` with `type="checkbox"`, and `aria-checked` and `role="checkbox"` **must** be on the host element. The `aria-hidden` attribute needs to be added if the checkbox is disabled, preventing iOS users from selecting it:

```tsx
render() {
  const { checked, disabled } = this;

  return (
    <Host
      aria-checked={`${checked}`}
      aria-hidden={disabled ? 'true' : null}
      role="checkbox"
    >
      <input
        type="checkbox"
      />
      ...
    </Host>
  );
}
```

#### NVDA

It is required to have `aria-checked` on the native input for checked to read properly and `disabled` to prevent tabbing to the input:

```tsx
render() {
  const { checked, disabled } = this;

  return (
    <Host
      aria-checked={`${checked}`}
      aria-hidden={disabled ? 'true' : null}
      role="checkbox"
    >
      <input
        type="checkbox"
        aria-checked={`${checked}`}
        disabled={disabled}
      />
      ...
    </Host>
  );
}
```

#### Labels

Labels should be passed directly to the component in the form of either visible text or an `aria-label`. The visible text can be set inside of a `label` element, and the `aria-label` can be set directly on the interactive element.

In the following example the `aria-label` is copied from the Host using `createAttributeController`. This allows developers to set `aria-label` on the host element since they do not have access to inside the shadow root.

> [!NOTE]
> Use `createAttributeController` to specify which attributes should be copied or `createAriaAttributeController` to copy all of the possible `aria` attributes.

The controller keeps the copy in sync when the host attribute changes after load. Both `inheritAttributes` and `inheritAriaAttributes` do the same copy but only once, so a change made after load never reaches the native element. Those are still the right choice for an attribute that is only read at load. An `aria-label`, `aria-description` or `role` written after load is replaced on the host with an empty string, so the host doesn't show up as a second node in the accessibility tree and a later removal still reaches the native element. Anything else written after load stays on the host as written.

> [!IMPORTANT]
> Pass `hostOwnedAttributes` for any attribute that should be copied at load but not watched afterwards, like the `aria-disabled` that `ion-button` renders on its `<Host>` from its `disabled` prop. Watching it would let the component's own renders overwrite a developer's value.
>
> Pass `keepOnHost` to `createAttributeController` when the component sometimes renders no element that can carry the copy, like `ion-card` without `href` or `button`, or the generic `div` of a non-clickable `ion-item`, which ARIA doesn't allow a name on. While it returns `true`, a value written after load stays on the host as written. Call the controller's `refresh()` when something it reads changes, so the value moves to match.

> [!NOTE]
> Attributes that reference an element by ID (`aria-labelledby`, `aria-describedby`, `aria-controls`, `aria-owns`, `aria-activedescendant`) cannot resolve a light DOM ID from inside the shadow root, so only copy those when the target is in the same tree. A form control that renders its native control in the shadow root can use `createAriaReferenceController` from `@utils/forms` for `aria-labelledby` and `aria-describedby`. It renders the referenced text inside the shadow root and points the native control at it, as `ion-input` and `ion-textarea` do.

```tsx
import { Prop, forceUpdate } from '@stencil/core';
import { createAttributeController } from '@utils/attribute-controller';
import type { AttributeController } from '@utils/attribute-controller';

...

private ariaController?: AttributeController;

@Prop() labelText?: string;

componentWillLoad() {
  this.ariaController = createAttributeController(this.el, ['aria-label'], () => forceUpdate(this));
}

connectedCallback() {
  // componentWillLoad does not run again when the host is moved.
  this.ariaController?.init();
}

disconnectedCallback() {
  this.ariaController?.destroy();
}

render() {
  return (
    <Host>
      <label>
        {this.labelText}
        <input type="checkbox" {...(this.ariaController?.attributes ?? {})} />
      </label>
    </Host>
  )
}
```

#### Hidden Input

A helper function to render a hidden input has been added, it can be added in the `render`:

```tsx
renderHiddenInput(true, el, name, (checked ? value : ''), disabled);
```

> This is required for the checkbox to work with forms.

#### Known Issues

When using VoiceOver on macOS, Chrome will announce the following when you are focused on a checkbox:

```
currently on a checkbox inside of a checkbox
```

This is a compromise we have to make in order for it to work with the other screen readers & Safari.


### Switch

#### Example Components

- [ion-toggle](https://github.com/ionic-team/ionic-framework/tree/main/core/src/components/toggle)

#### Voiceover

In order for VoiceOver to work properly with a switch component there must be a native `input` with `type="checkbox"` and `role="switch"`, and `aria-checked` and `role="switch"` **must** be on the host element. The `aria-hidden` attribute needs to be added if the switch is disabled, preventing iOS users from selecting it:

```tsx
render() {
  const { checked, disabled } = this;

  return (
    <Host
      aria-checked={`${checked}`}
      aria-hidden={disabled ? 'true' : null}
      role="switch"
    >
      <input
        type="checkbox"
        role="switch"
      />
      ...
    </Host>
  );
}
```

#### NVDA

It is required to have `aria-checked` on the native input for checked to read properly and `disabled` to prevent tabbing to the input:

```tsx
render() {
  const { checked, disabled } = this;

  return (
    <Host
      aria-checked={`${checked}`}
      aria-hidden={disabled ? 'true' : null}
      role="switch"
    >
      <input
        type="checkbox"
        role="switch"
        aria-checked={`${checked}`}
        disabled={disabled}
      />
      ...
    </Host>
  );
}
```

#### Labels

Labels should be passed directly to the component in the form of either visible text or an `aria-label`. The visible text can be set inside of a `label` element, and the `aria-label` can be set directly on the interactive element.

In the following example the `aria-label` is copied from the Host using `createAttributeController`. This allows developers to set `aria-label` on the host element since they do not have access to inside the shadow root.

> [!NOTE]
> Use `createAttributeController` to specify which attributes should be copied or `createAriaAttributeController` to copy all of the possible `aria` attributes.

The controller keeps the copy in sync when the host attribute changes after load. Both `inheritAttributes` and `inheritAriaAttributes` do the same copy but only once, so a change made after load never reaches the native element. Those are still the right choice for an attribute that is only read at load. An `aria-label`, `aria-description` or `role` written after load is replaced on the host with an empty string, so the host doesn't show up as a second node in the accessibility tree and a later removal still reaches the native element. Anything else written after load stays on the host as written.

> [!IMPORTANT]
> Pass `hostOwnedAttributes` for any attribute that should be copied at load but not watched afterwards, like the `aria-disabled` that `ion-button` renders on its `<Host>` from its `disabled` prop. Watching it would let the component's own renders overwrite a developer's value.
>
> Pass `keepOnHost` to `createAttributeController` when the component sometimes renders no element that can carry the copy, like `ion-card` without `href` or `button`, or the generic `div` of a non-clickable `ion-item`, which ARIA doesn't allow a name on. While it returns `true`, a value written after load stays on the host as written. Call the controller's `refresh()` when something it reads changes, so the value moves to match.

> [!NOTE]
> Attributes that reference an element by ID (`aria-labelledby`, `aria-describedby`, `aria-controls`, `aria-owns`, `aria-activedescendant`) cannot resolve a light DOM ID from inside the shadow root, so only copy those when the target is in the same tree. A form control that renders its native control in the shadow root can use `createAriaReferenceController` from `@utils/forms` for `aria-labelledby` and `aria-describedby`. It renders the referenced text inside the shadow root and points the native control at it, as `ion-input` and `ion-textarea` do.

```tsx
import { Prop, forceUpdate } from '@stencil/core';
import { createAttributeController } from '@utils/attribute-controller';
import type { AttributeController } from '@utils/attribute-controller';

...

private ariaController?: AttributeController;

@Prop() labelText?: string;

componentWillLoad() {
  this.ariaController = createAttributeController(this.el, ['aria-label'], () => forceUpdate(this));
}

connectedCallback() {
  // componentWillLoad does not run again when the host is moved.
  this.ariaController?.init();
}

disconnectedCallback() {
  this.ariaController?.destroy();
}

render() {
  return (
    <Host>
      <label>
        {this.labelText}
        <input type="checkbox" role="switch" {...(this.ariaController?.attributes ?? {})} />
      </label>
    </Host>
  )
}
```

#### Hidden Input

A helper function to render a hidden input has been added, it can be added in the `render`:

```tsx
renderHiddenInput(true, el, name, (checked ? value : ''), disabled);
```

> This is required for the switch to work with forms.


#### Known Issues

When using VoiceOver on macOS or iOS, Chrome will announce the switch as a checked or unchecked `checkbox`:

```
You are currently on a switch. To select or deselect this checkbox, press Control-Option-Space.
```

There is a WebKit bug open for this: https://bugs.webkit.org/show_bug.cgi?id=196354

### Accordion

#### Example Components

- [ion-accordion](https://github.com/ionic-team/ionic-framework/tree/master/core/src/components/accordion)
- [ion-accordion-group](https://github.com/ionic-team/ionic-framework/tree/master/core/src/components/accordion-group)

#### NVDA

In order to use the arrow keys to navigate the accordions, users must be in "Focus Mode". Typically, NVDA automatically switches between Browse and Focus modes when inside of a form, but not every accordion needs a form.

You can either wrap your `ion-accordion-group` in a form, or manually toggle Focus Mode using NVDA's keyboard shortcut.


## Overlay Focus Trap

Overlays (`ion-alert`, `ion-action-sheet`, `ion-loading`, `ion-modal`, `ion-popover`) trap keyboard focus so that `Tab`/`Shift+Tab` cycle only through the controls inside the open overlay. This trap lives in [`core/src/utils/overlays.ts`](../core/src/utils/overlays.ts) and is intentionally generic. It does not reference any component's private class names or tag names.

The trap drops matches that cannot take focus: an element matched by the focusable query (`focusableQueryString` in [`core/src/utils/focus-trap.ts`](../core/src/utils/focus-trap.ts)) is skipped when it is a shadow host with no `tabindex` and nothing focusable (or an `a[href]`) in its shadow root. This check keeps every element without a shadow root. An `ion-item` that carries `ion-focusable` only to draw the focus indicator for a slotted control is therefore skipped without any marker, and the control itself is the tab stop. The trap also drops matches that are not rendered (`checkVisibility()` returns false), such as a button inside a collapsed `ion-accordion` or a closed inline overlay. Browsers without `checkVisibility()` keep every match.

Beyond that, components mark their elements with one of four `data-*` attributes that the trap reads. These markers keep the contract explicit, and the trap never needs to know which components are inside it. The checks above are the one exception, since they read what a component renders, so changing a component's shadow DOM or layout can change whether the trap treats it as a tab stop.

| Attribute | Applies to | Example components | Description |
| --- | --- | --- | --- |
| `data-roving-focus` | the **group container** | [`ion-radio-group`](https://github.com/ionic-team/ionic-framework/tree/main/core/src/components/radio-group), [`ion-action-sheet`](https://github.com/ionic-team/ionic-framework/tree/main/core/src/components/action-sheet) | Marks a group whose focusable descendants share a single roving `tabindex`. The trap treats the whole group as one tab stop and resolves focus to its active member, so `Tab` moves on to the next control instead of cycling within the group. |
| `data-focus-order="N"` | an **individual item** whose visual order differs from DOM order | [`ion-modal`](https://github.com/ionic-team/ionic-framework/tree/main/core/src/components/modal) (drag handle), [`ion-select-modal`](https://github.com/ionic-team/ionic-framework/tree/main/core/src/components/select-modal) (Cancel button) | Gives the element an explicit position in the tab sequence. Elements without the attribute keep their visual order and are visited first; elements with it follow, sorted by ascending numeric value. |
| `data-focus-ignore` | a **wrapper** that is not a real tab stop | [`ion-select-modal`](https://github.com/ionic-team/ionic-framework/tree/main/core/src/components/select-modal) (option wrappers) | Removes the element from the tab sequence. The real control inside it (the radio or checkbox) remains the tab stop. |
| `data-focus-expand` | the **host** of a form control that renders its native control in a shadow root | [`ion-input`](https://github.com/ionic-team/ionic-framework/tree/main/core/src/components/input), [`ion-textarea`](https://github.com/ionic-team/ionic-framework/tree/main/core/src/components/textarea) | Replaces the host with the tab stops it renders, such as a slotted button, the native control, and the clear button, in the order they are rendered. |

_The `data-roving-focus`, `data-focus-ignore` and `data-focus-expand` attributes are booleans that take no value, so the bare attribute is enough. Only `data-focus-order` takes a value, which is its numeric position._

### Guidelines

- Set `data-roving-focus` on the container that manages the roving tabindex (e.g. the radio group), not on each member. In a roving group only one member is tabbable at a time (`tabIndex="0"`) while the rest are `tabIndex="-1"` and skipped by the focusable query. The marker tells the trap to treat the whole group as a single Tab stop, represented by whichever member currently holds `tabIndex="0"`.
- `data-focus-order` values only need to be relative (e.g. Modal sheet handle `1`, Cancel button `2`). They are numeric so the trap stays component-agnostic.
- Use `data-focus-ignore` instead of removing `ion-focusable`/`tabindex` when an element the trap would keep (one without a shadow root, one with a `tabindex`, or a shadow host with a focusable element inside, such as a clickable `ion-item`) must keep its focus styling but should not be an independent tab stop. A shadow host that cannot take focus needs no marker; the trap skips it. The select modal's option wrappers are such hosts and keep the marker only as an explicit opt-out.
- These attributes have no associated CSS, so adding them does not affect rendering.

### References

- [Focus-trap implementation](../core/src/utils/overlays.ts)
- [Focusable query and `isFocusableAndRendered`](../core/src/utils/focus-trap.ts)
- [WAI-ARIA APG roving tabindex pattern](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/#kbd_roving_tabindex)


## Rendering Anchor or Button

Certain components can render an `<a>` or a `<button>` depending on the presence of an `href` attribute.

### Example Components

- [ion-button](https://github.com/ionic-team/ionic-framework/tree/main/core/src/components/button)
- [ion-card](https://github.com/ionic-team/ionic-framework/tree/main/core/src/components/card)
- [ion-fab-button](https://github.com/ionic-team/ionic-framework/tree/main/core/src/components/fab-button)
- [ion-item-option](https://github.com/ionic-team/ionic-framework/tree/main/core/src/components/item-option)
- [ion-item](https://github.com/ionic-team/ionic-framework/tree/main/core/src/components/item)

### Component Structure

#### JavaScript

In order to implement a component with a dynamic tag type, set the property that it uses to switch between them, we use `href`:

```jsx
/**
 * Contains a URL or a URL fragment that the hyperlink points to.
 * If this property is set, an anchor tag will be rendered.
 */
@Prop() href: string | undefined;
```

Then use that in order to render the tag:

```jsx
render() {
  const TagType = href === undefined ? 'button' : 'a' as any;

  return (
    <Host>
      <TagType>
        <slot></slot>
      </TagType>
    </Host>
  );
}
```

If the component can render an `<a>`, `<button>` or a `<div>` add in more properties such as a `button` attribute in order to check if it should render a button.

## Converting Scoped to Shadow

### CSS

There will be some CSS issues when converting to shadow. Below are some of the differences.

**Targeting host + slotted child**

```css
/* IN SCOPED */
:host(.ion-color)::slotted(ion-segment-button)

/* IN SHADOW*/
:host(.ion-color) ::slotted(ion-segment-button)
```

**Targeting host-context + host (with a :not)**

```tsx
'in-toolbar-color': hostContext('ion-toolbar[color]', this.el),
```

```css
/* IN SCOPED */
:host-context(ion-toolbar.ion-color):not(.ion-color) {

/* IN SHADOW */
:host(.in-toolbar-color:not(.ion-color)) {
```

**Targeting host-context + host (with a :not) > slotted child**

```tsx
'in-toolbar': hostContext('ion-toolbar', this.el),
'in-toolbar-color': hostContext('ion-toolbar[color]', this.el),
```

```css
/* IN SCOPED */
:host-context(ion-toolbar:not(.ion-color)):not(.ion-color)::slotted(ion-segment-button) {

/* IN SHADOW*/
:host(.in-toolbar:not(.in-toolbar-color):not(.ion-color)) ::slotted(ion-segment-button) {
```

See [Parent Context](#parent-context) for when to set a host class with `hostContext`.

### Parent Context

In scoped components, Stencil rewrites `:host-context()` into descendant selectors that work in every browser. In shadow components, the browser handles `:host-context()` itself, and only Chromium supports it. Styles that depend on an ancestor need a different approach after converting.

When the ancestor is known at render time, set a class on the host with the `hostContext` utility and target that class with `:host()`. Pass tag names to `hostContext` rather than classes that the ancestor adds when it renders. Tag names state exactly which components the styles apply to, and they do not depend on another component's internal classes:

```tsx
// ✅ Correct
'in-item': hostContext('ion-item', this.el),

// ❌ Incorrect: `.item` is an internal class added by several components when they render
'in-item': hostContext('.item', this.el),
```

```css
/* IN SCOPED */
:host-context(ion-item) {

/* IN SHADOW */
:host(.in-item) {
```

Combine a tag name with a class or attribute only when it describes the ancestor's state, such as `hostContext('ion-toolbar[color]', this.el)` or `hostContext('ion-item.ion-color', this.el)`. This is only checked when the component renders, so adding or removing `color` on the item afterward does not update `in-item-color`. This is an accepted limitation for item color, which is rarely changed after render.

`hostContext` only runs when the component renders, so it does not update when the ancestor's classes change later. When the styles depend on ancestor state that changes after render, such as a disabled state reported by a child, move the styles to the ancestor and target the child with `::slotted()`:

```css
/* IN SCOPED (label.scss) */
:host-context(.item-interactive-disabled:not(.item-multiple-inputs)) {
  opacity: 0.3;
}

/* IN SHADOW (item.common.scss) */
:host(.item-interactive-disabled:not(.item-multiple-inputs)) ::slotted(ion-label) {
  opacity: 0.3;
}
```

## Sass Variables

For guidelines on when to use Sass Variables, see the [Sass Guidelines](./sass-guidelines.md).

## CSS Shadow Parts

For guidelines on adding CSS shadow parts, see the [CSS Shadow Parts Guidelines](./shadow-parts-guidelines.md).

## Icons

### Styling

When sizing `<ion-icon>` elements, use `font-size` instead of `width` and `height` properties. `<ion-icon>` now supports both SVG icons and font-based icons (web fonts), and font icons only respond to `font-size`, not `width` and `height`.

✅ **Correct**

```scss
::slotted(ion-icon) {
  font-size: 24px;
}
```

❌ **Incorrect**

```scss
// Don't do this
::slotted(ion-icon) {
  width: 24px;
  height: 24px;
}
```

### Global Config

When a component renders an icon chosen by the framework, expose a global config property so the icon can be overridden across an entire application.

Name the property after the component and the icon it replaces, such as `accordionToggleIcon`, `reorderHandleIcon`, or `searchbarClearIcon`. Declare it in [`IonicConfig`](/core/src/utils/config.ts), then read it from a getter that falls back to the component's default:

```tsx
/**
 * Get the icon to use for the clear icon.
 * If an icon is set on the component, use that.
 * Otherwise, use the icon set in the config.
 * If no icon is set in the config, use the default icon.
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
```

If the component does not have a property that allows the developer to override the icon, remove the component-level override from the getter and simplify the comment accordingly.

Icons that the developer supplies do not need a config property, because the developer already controls them. The `icon` on an `ion-action-sheet` button is one example.

For guidelines on exposing the icon for styling, see the [CSS Shadow Parts Guidelines](./shadow-parts-guidelines.md).

## RTL

Components must follow the text direction of the nearest ancestor with a `dir` attribute, and must update when that direction changes. Handle direction in CSS or in JavaScript at the time it is needed. Do not add classes such as `my-cmp-rtl` to the host during render. A class set during render is not updated when `dir` changes on an ancestor, so the styles fall out of date.

Use the first approach that applies:

1. **Logical properties**: Avoid physical values such as `left` and `right`. When a logical property exists, use it or the mixin that outputs it. The `margin`, `padding` and `position` mixins output logical properties such as `margin-inline-start` and `inset-inline-start`:

    ```scss
    @include margin(0, 8px, 0, 16px);
    ```

2. **RTL mixins**: When there is no logical property, use the RTL-aware mixin. For example, to make `transform-origin` RTL-aware, use the `transform-origin` mixin:

    ```scss
    @include transform-origin(start, center);
    ```

    This outputs `transform-origin: left center` in LTR and `transform-origin: right center` in RTL. For properties without a dedicated mixin, wrap the RTL styles in the `rtl()` mixin.

    Inside shadow components, these mixins output a `:dir(rtl)` selector, which follows the nearest ancestor with a `dir` attribute and is supported by Chrome 120+, Firefox and Safari 16.4+. Browsers without `:dir()` support get a `:host-context([dir=rtl])` selector instead, which Chromium supports. It matches any ancestor with `dir="rtl"`, so in Chrome 89 - 119 an LTR section inside an RTL page still gets the RTL styles. In Safari 16.4 - 16.x, `:dir()` does not update when the direction changes after the page loads ([WebKit bug 257133](https://bugs.webkit.org/show_bug.cgi?id=257133)). Safari 17+ is not affected.

3. **JavaScript**: When direction affects behavior that CSS cannot express, such as gesture math, animations or positioning, call `isRTL(this.el)` from `@utils/rtl` at the time the value is needed. Do not store the result during render.

    ```tsx
    private onMove(detail: GestureDetail) {
      const rtl = isRTL(this.el);
      const delta = rtl ? -detail.deltaX : detail.deltaX;
      ...
    }
    ```

## Themes vs. Modes

Themes and modes are two different concepts in Ionic. Themes refer to the "look" of the component, such as the stylesheet that is used. Modes refer to the "behavior" of the component, such as the platform specific behaviors on iOS and Android.

To detect the theme, you can use the `getIonTheme` function:

```tsx
const theme = getIonTheme(this);

return (
  <Host class={theme}>
    {theme === "md" && <ion-ripple-effect></ion-ripple-effect>}
  </Host>
);
```

Theme can be both used for styling decisions and conditional rendering of elements. For example, the ripple effect is only used in the Material Design theme.

To detect the mode, you can use the `getIonMode` function:

```tsx
const mode = getIonMode(this);

if (mode === "ios") {
  enableRubberBandScrolling();
}
```

Mode can be used for behavior tied to the platform the app is running on. For example, iOS has rubber band scrolling, while Android does not.

Use mode for functionality that remains consistent across all themes but is intended specifically for a certain platform.

Functionality that is applied only to a specific theme should use theme.

## Adding New Components with Native Input Support

When creating a new component that renders native input elements (such as `<input>` or `<textarea>`), there are several steps required to ensure proper form integration across all frameworks (Angular, React, and Vue).

### Angular Integration

#### Value Accessors

For Angular integration, you should use one of the existing value accessors based on your component's needs. Choose the one that most closely matches your component's behavior:

- For text input (handles string values): Use [`TextValueAccessorDirective`](/packages/angular/src/lazy/directives/control-value-accessors/text-value-accessor.ts) which handles `ion-input:not([type=number])`, `ion-input-otp[type=text]`, `ion-textarea`, and `ion-searchbar`
- For numeric input (converts string to number): Use [`NumericValueAccessorDirective`](/packages/angular/src/lazy/directives/control-value-accessors/numeric-value-accessor.ts) which handles `ion-input[type=number]`, `ion-input-otp:not([type=text])`, and `ion-range`
- For boolean input (handles true/false): Use [`BooleanValueAccessorDirective`](/packages/angular/src/lazy/directives/control-value-accessors/boolean-value-accessor.ts) which handles `ion-checkbox` and `ion-toggle`
- For select-like input (handles option selection): Use [`SelectValueAccessorDirective`](/packages/angular/src/lazy/directives/control-value-accessors/select-value-accessor.ts) which handles `ion-select`, `ion-radio-group`, `ion-segment`, and `ion-datetime`

These value accessors are already set up in the `@ionic/angular` package and handle all the necessary form integration. You don't need to create a new value accessor unless your component has unique requirements that aren't covered by these existing ones.

For example, if your component renders a text input, it should be included in the `TextValueAccessorDirective` selector in [`text-value-accessor.ts`](/packages/angular/src/lazy/directives/control-value-accessors/text-value-accessor.ts):

```diff
@Directive({
-  selector: 'ion-input:not([type=number]),ion-input-otp[type=text],ion-textarea,ion-searchbar',
+  selector: 'ion-input:not([type=number]),ion-input-otp[type=text],ion-textarea,ion-searchbar,ion-new-component',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: TextValueAccessorDirective,
      multi: true,
    },
  ],
})
```

You'll also need to add your component's type to the value accessor's type definitions. For example, in the `TextValueAccessorDirective`, you would add your component's type to the `_handleInputEvent` method:

```diff
@HostListener('ionInput', ['$event.target'])
_handleInputEvent(
-  el: HTMLIonInputElement | HTMLIonInputOtpElement | HTMLIonTextareaElement | HTMLIonSearchbarElement
+  el: HTMLIonInputElement | HTMLIonInputOtpElement | HTMLIonTextareaElement | HTMLIonSearchbarElement | HTMLIonNewComponentElement
): void {
  this.handleValueChange(el, el.value);
}
```

If your component needs special handling for value changes, you'll also need to update the `registerOnChange` method. For example, if your component needs to handle numeric values:

```diff
registerOnChange(fn: (_: number | null) => void): void {
-  if (this.el.nativeElement.tagName === 'ION-INPUT' || this.el.nativeElement.tagName === 'ION-INPUT-OTP') {
+  if (this.el.nativeElement.tagName === 'ION-INPUT' || this.el.nativeElement.tagName === 'ION-INPUT-OTP' || this.el.nativeElement.tagName === 'ION-NEW-COMPONENT') {
    super.registerOnChange((value: string) => {
      fn(value === '' ? null : parseFloat(value));
    });
  } else {
    super.registerOnChange(fn);
  }
}
```

#### Standalone Directive

For standalone components, create a directive in the [standalone package](/packages/angular/src/standalone/directives). Look at the implementation of the most similar existing component as a reference:

- For text/numeric inputs: See [ion-input](/packages/angular/src/standalone/directives/input.ts) or [ion-input-otp](/packages/angular/src/standalone/directives/input-otp.ts)
- For boolean inputs: See [ion-checkbox](/packages/angular/src/standalone/directives/checkbox.ts) or [ion-toggle](/packages/angular/src/standalone/directives/toggle.ts)
- For select-like inputs: See [ion-select](/packages/angular/src/standalone/directives/select.ts) or [ion-radio-group](/packages/angular/src/standalone/directives/radio-group.ts)

Boolean inputs take the `nullableBooleanAttribute` transform, so that they can be set by attribute presence the same way they can on the generated proxies:

```typescript
import { inputNames } from '@ionic/angular/common';

import { nullableBooleanAttribute } from './angular-component-lib/boolean-attribute';

const NEW_COMPONENT_INPUTS = [{ name: 'disabled', transform: nullableBooleanAttribute }, 'mode'];
const NEW_COMPONENT_PROXY_INPUTS = inputNames(NEW_COMPONENT_INPUTS);
```

Pass `NEW_COMPONENT_INPUTS` to `@Component({ inputs })` and `NEW_COMPONENT_PROXY_INPUTS` to `@ProxyCmp({ inputs })`. Unlike Angular's own `booleanAttribute`, the transform passes `null` and `undefined` through rather than coercing them to `false`, because components frequently treat them as a state distinct from `false`.

Wrappers under [`common/`](/packages/angular/src/common) import both by relative path instead: `nullableBooleanAttribute` from `../utils/boolean-attribute`, since the output target only copies `angular-component-lib/` next to the files it generates, and `inputNames` from `../utils/proxy`, since they sit inside the package that defines it.

After creating the directive, you need to export it in two places:

1. First, add your component to the directives export group in [`packages/angular/src/standalone/directives/index.ts`](/packages/angular/src/standalone/directives/index.ts):

```typescript
export { IonNewComponent } from './new-component';
```

2. Then, add it to the main standalone package's index file in [`packages/angular/src/standalone/index.ts`](/packages/angular/src/standalone/index.ts):

```typescript
export {
  IonCheckbox,
  IonDatetime,
  IonInput,
  IonInputOtp,
  IonNewComponent, // Add your new component here
  // ... other components
} from './directives';
```

This ensures your component is properly exported and available for use in standalone Angular applications.

#### Output Target Configuration

Update the `angularOutputTarget` configuration in [`stencil.config.ts`](/core/stencil.config.ts) to exclude your new component from the generated proxies. This is necessary because value accessors for these components are manually implemented in the standalone package.

```typescript
angularOutputTarget({
  // ... other config
  excludeComponents: [
    ...excludeComponents,
    // ... other excludes
    /**
     * Value Accessors are manually implemented in the `@ionic/angular/standalone` package.
     */
    'ion-new-component'
  ]
})
```

### Angular Tests

Add tests for the new component to the existing Angular test files:

- **(Lazy) Inputs**
  - [`inputs.component.html`](/packages/angular/test/base/src/app/lazy/inputs/inputs.component.html)
  - [`inputs.component.ts`](/packages/angular/test/base/src/app/lazy/inputs/inputs.component.ts)
  - [`inputs.spec.ts`](/packages/angular/test/base/e2e/src/lazy/inputs.spec.ts)
- **(Lazy) Form**
  - [`form.component.html`](/packages/angular/test/base/src/app/lazy/form/form.component.html)
  - [`form.component.ts`](/packages/angular/test/base/src/app/lazy/form/form.component.ts)
  - [`form.spec.ts`](/packages/angular/test/base/e2e/src/lazy/form.spec.ts)
- **(Standalone) Value Accessors**
  - [`value-accessors/`](/packages/angular/test/base/src/app/standalone/value-accessors)
  - [`value-accessors.spec.ts`](/packages/angular/test/base/e2e/src/standalone/value-accessors.spec.ts)

These files contain tests for form integration and input behavior. Review how similar components are tested and add the new component to the relevant test files.

### Vue Integration

#### Output Target Configuration

Update the `vueOutputTarget` configuration in [`stencil.config.ts`](/core/stencil.config.ts):

- Add your new component to the appropriate `componentModels` array, based on its behavior:
  - For boolean inputs, add to the array with `targetAttr: 'checked'` and `event: 'ion-change'`
  - For select-like inputs, add to the array with `targetAttr: 'value'` and `event: 'ion-change'`
  - For text/numeric inputs, add to the array with `targetAttr: 'value'` and `event: 'ion-input'`

For example, if your component is a text input, add it to:
```js
vueOutputTarget({
  // ... other config
  componentModels: [
    // ... other models
    {
      elements: ['ion-input', 'ion-input-otp', 'ion-searchbar', 'ion-textarea', 'ion-range', 'ion-new-component'],
      targetAttr: 'value',
      event: 'ion-input',
    }
  ],
}),
```

Look at similar components in the `componentModels` arrays to determine the correct placement.

### Vue Tests

- **Inputs**
  - [`Inputs.vue`](/packages/vue/test/base/src/views/Inputs.vue)
  - [`inputs.cy.js`](/packages/vue/test/base/tests/e2e/specs/inputs.cy.js)

These files contain tests for input behavior. Review how similar components are tested and add the new component to the relevant test files.

### React Integration

React components are automatically generated from the core component definitions. No additional configuration is needed.

### React Tests

- **Inputs**
  - [`Inputs.tsx`](/packages/react/test/base/src/pages/Inputs.tsx)
  - [`inputs.cy.ts`](/packages/react/test/base/tests/e2e/specs/components/inputs.cy.ts)

These files contain tests for input behavior. Review how similar components are tested and add the new component to the relevant test files.

### Interface Exports

Add your component's interfaces to the framework packages:

1. Angular ([`packages/angular/src/lazy/index.ts`](/packages/angular/src/lazy/index.ts) and [`packages/angular/src/standalone/index.ts`](/packages/angular/src/standalone/index.ts), which exports these from `@ionic/core/components` instead):
```typescript
export {
  NewComponentCustomEvent,
  NewComponentChangeEventDetail,
  NewComponentInputEventDetail,
  // ... other event interfaces
} from '@ionic/core';
```

2. React ([`packages/react/src/components/index.ts`](/packages/react/src/components/index.ts)):
```typescript
export {
  NewComponentCustomEvent,
  NewComponentChangeEventDetail,
  NewComponentInputEventDetail,
  // ... other event interfaces
} from '@ionic/core/components';
```

3. Vue ([`packages/vue/src/index.ts`](/packages/vue/src/index.ts)):
```typescript
export {
  NewComponentCustomEvent,
  NewComponentChangeEventDetail,
  NewComponentInputEventDetail,
  // ... other event interfaces
} from '@ionic/core/components';
```
