# Breaking Changes

This is a comprehensive list of the breaking changes introduced in the major version releases of Ionic Framework.

## Versions

- [Version 10.x](#version-10x)
- [Version 9.x](./BREAKING_ARCHIVE/v9.md)
- [Version 8.x](./BREAKING_ARCHIVE/v8.md)
- [Version 7.x](./BREAKING_ARCHIVE/v7.md)
- [Version 6.x](./BREAKING_ARCHIVE/v6.md)
- [Version 5.x](./BREAKING_ARCHIVE/v5.md)
- [Version 4.x](./BREAKING_ARCHIVE/v4.md)
- [Legacy](https://github.com/ionic-team/ionic-v3/blob/master/CHANGELOG.md)

## Version 10.x

- [Browser and Platform Support](#version-10x-browser-platform-support)
- [Components](#version-10x-components)
  - [Button](#version-10x-button)
  - [Card](#version-10x-card)
  - [Checkbox](#version-10x-checkbox)
  - [Chip](#version-10x-chip)
  - [Datetime](#version-10x-datetime)
  - [Grid](#version-10x-grid)
  - [Input](#version-10x-input)
  - [Input Otp](#version-10x-input-otp)
  - [Item Sliding](#version-10x-item-sliding)
  - [Label](#version-10x-label)
  - [Nav Link](#version-10x-nav-link)
  - [Radio Group](#version-10x-radio-group)
  - [Refresher](#version-10x-refresher)
  - [Route](#version-10x-route)
  - [Route Redirect](#version-10x-route-redirect)
  - [Searchbar](#version-10x-searchbar)
  - [Select](#version-10x-select)
  - [Textarea](#version-10x-textarea)
- [Framework Specific](#version-10x-framework-specific)
  - [Angular](#version-10x-angular)

<h2 id="version-10x-browser-platform-support">Browser and Platform Support</h2>

This section details the desktop browser and mobile platform versions that are supported by Ionic 10.

**Minimum Browser Versions**
| Desktop Browser | Supported Versions |
| --------------- | ------------------ |
| Chrome          | 89+                |
| Safari          | 17+                |
| Edge            | 89+                |
| Firefox         | 89+                |

**Minimum Mobile Platform Versions**
| Platform | Supported Version      |
| -------- | ---------------------- |
| iOS      | 17+                    |
| Android  | 5.1+ with Chromium 89+ |

<h2 id="version-10x-components">Components</h2>

<h4 id="version-10x-button">Button</h4>

- The `border-radius` of the `ios` and `md` button now defaults to `6px` and `999px` instead of `14px` and `4px`, respectively, in accordance with the iOS and Material Design 3 guidelines. To revert to the previous appearance, set the `shape` to `"soft"` for `md` and override the `--border-radius` CSS variable for `ios` to `14px`, or set it to a different value entirely.

<h4 id="version-10x-card">Card</h4>

- **ion-card**: The `border-radius` of the `ios` and `md` card now defaults to `14px` and `12px` instead of `8px` and `4px`, respectively, in accordance with the iOS and Material Design 3 guidelines. To revert to the previous appearance, set the `shape` to `"soft"`, or override the `--border-radius` CSS variable to specify a different value.

- **ion-card-content**: The `ion-card-content` component has been updated to Shadow DOM. With this update, all card-related components now use Shadow DOM for style encapsulation. The default styles for heading elements inside `ion-card-content` have been removed. If you need custom styling for headings, you can add your own CSS targeting these elements. For example:

  ```css
  ion-card-content h1 {
    margin-top: 0;
    margin-bottom: 2px;

    font-size: 1.5rem;
  }

  ion-card-content h2 {
    margin-top: 2px;
    margin-bottom: 2px;

    font-size: 1rem;
  }

  ion-card-content h3,
  ion-card-content h4,
  ion-card-content h5,
  ion-card-content h6 {
    margin-top: 2px;
    margin-bottom: 2px;

    font-size: 0.875rem;
  }
  ```

<h4 id="version-10x-checkbox">Checkbox</h4>

- The `container` CSS shadow part is now the element that wraps the checkmark instead of the `svg` element that draws it. The part still controls the checkbox's size, border, and background, so existing styles for those properties are unaffected.

  SVG-specific properties such as `fill`, `stroke` and `stroke-width` no longer have any effect through `::part(container)` because `container` is no longer an SVG element. To set the color of the checkmark, use the `icon` part instead:

  ```diff
  - ion-checkbox::part(container) {
  -   stroke: purple;
  - }
  + ion-checkbox::part(icon) {
  +   color: purple;
  + }
  ```

  The `--checkmark-color` CSS variable can also be used to set the checkmark color. Both `::part(icon)` and `--checkmark-color` apply to the default checkmark as well as to an icon set with the `checkboxCheckedIcon` or `checkboxIndeterminateIcon` global config options. In contrast, the `mark` part only applies to states that do not have a configured icon.

  Setting `color` on the `container` part has no effect because the icon sets its own color.

  To change the thickness of the default checkmark, use the `--checkmark-width` CSS variable or set `stroke-width` on the `mark` part. These apply to each state (`checked` and `indeterminate`) unless an icon is configured for that state. For example, when `checkboxCheckedIcon` is configured, these properties do not apply to the checked state but continue to apply to the indeterminate state. Similarly, when `checkboxIndeterminateIcon` is configured, they do not apply to the indeterminate state but continue to apply to the checked state.

  For a configured Ionicon drawn with a stroke, set `--ionicon-stroke-width` on the `icon` part. For a configured SVG, set `stroke-width` on the `icon` part; this applies unless the SVG sets its own `stroke-width`.

<h4 id="version-10x-chip">Chip</h4>

- The `border-radius` of the `ios` and `md` chip now defaults to `10px` and `8px`, respectively, instead of `16px` in accordance with the iOS and Material Design 3 guidelines. To revert to the previous appearance, set the `shape` to `"round"`, or override the `--border-radius` CSS variable to specify a different value.

<h4 id="version-10x-datetime">Datetime</h4>

- The `ion-buttons` component has been removed from the internal implementation of `ion-datetime` and is no longer required when passing custom buttons to the `slot="buttons"`. When providing custom buttons, use a `div` element instead of `ion-buttons`. While existing code using `ion-buttons` may continue to work visually, future updates to the `ion-buttons` component may cause any styles you rely on to break.

<h4 id="version-10x-grid">Grid</h4>

- The properties `pull` and `push` have been deprecated and no longer work. A similar look can be achieved with the newly added property `order`.

<h5>Example 1: Swap two columns</h5>

**Version up to 9.x**

```html
<ion-grid>
  <ion-row>
    <ion-col push="4">1</ion-col>
    <ion-col pull="4">2</ion-col>
    <ion-col>3</ion-col>
  </ion-row>
</ion-grid>
```

**Version 10.x+**

```html
<ion-grid>
  <ion-row>
    <ion-col order="2">1</ion-col>
    <ion-col order="1">2</ion-col>
    <ion-col order="3">3</ion-col>
  </ion-row>
</ion-grid>
```

<h5>Example 2: Reorder columns with specific sizes</h5>

To reorder two columns where column 1 has `size="9" push="3"` and column 2 has `size="3" pull="9"`:

**Version up to 9.x**

```html
<ion-grid>
  <ion-row>
    <ion-col push="3">1</ion-col>
    <ion-col pull="9">2</ion-col>
  </ion-row>
</ion-grid>
```

**Version 10.x+**

```html
<ion-grid>
  <ion-row>
    <ion-col order="2">1</ion-col>
    <ion-col size="3" order="1">2</ion-col>
  </ion-row>
</ion-grid>
```

<h5>Example 3: Push</h5>

**Version up to 9.x**

```html
<ion-grid>
  <ion-row>
    <ion-col size="auto" push="1">
      <div>ion-col push 1</div>
    </ion-col>
    <ion-col size="auto" push="1">
      <div>ion-col push 1</div>
    </ion-col>
  </ion-row>
</ion-grid>
```

**Version 10.x+**

```html
<ion-grid>
  <ion-row>
    <ion-col size="auto" offset="1">
      <div>ion-col size="auto" offset="1"</div>
    </ion-col>
    <ion-col size="auto">
      <div>ion-col size="auto"</div>
    </ion-col>
  </ion-row>
</ion-grid>
```

<h5>Example 4: Push and Pull</h5>

**Version up to 9.x**

```html
<ion-grid>
  <ion-row>
    <ion-col size="3" size-md="6" push="9" push-md="6">
      <div>ion-col size="3" size-md="6" push="9" push-md="6"</div>
    </ion-col>
    <ion-col size="9" size-md="6" pull="3" pull-md="6">
      <div>ion-col size="9" size-md="6" pull="3" pull-md="6"</div>
    </ion-col>
  </ion-row>
</ion-grid>
```

**Version 10.x+**

```html
<ion-grid>
  <ion-row>
    <ion-col size="auto" order="2" order-md="2">
      <div>ion-col size="auto" order="2" order-md="2"</div>
    </ion-col>
    <ion-col size="auto" order="1" order-md="1">
      <div>ion-col size="auto" order="1" order-md="1"</div>
    </ion-col>
  </ion-row>
</ion-grid>
```

<h4 id="version-10x-input">Input</h4>

Converted `ion-input` to use [Shadow DOM](https://developer.mozilla.org/en-US/docs/Web/Web_Components/Using_shadow_DOM).

If you were targeting the internals of `ion-input` in your CSS, you will need to target the `wrapper`, `container`, `label`, `native`, `supporting-text`, `helper-text`, `error-text`, `counter`, `bottom`, `start`, `control`, `end`, or `clear-button` [Shadow Parts](https://ionicframework.com/docs/theming/css-shadow-parts) instead, or use the provided CSS Variables.

The internal wrappers are no longer reachable as descendants. Slotted content stays in the light DOM, so it is still reachable directly:

```diff
-ion-input .input-control .native-wrapper { }
+ion-input::part(container) { }

-ion-input input { }
+ion-input::part(native) { }

-ion-input .input-start [slot="start"] { }
+ion-input [slot="start"] { }

-ion-input .input-end [slot="end"] { }
+ion-input [slot="end"] { }

-ion-input .input-clear-icon { }
+ion-input::part(clear-button) { }
```

To style the wrappers themselves rather than the slotted content, use `ion-input::part(start)` and `ion-input::part(end)`.

The native `<input>` is no longer reachable with DOM queries such as `querySelector`. Use the `getInputElement()` method to access it instead:

```diff
- const nativeInput = ionInput.querySelector('input');
+ const nativeInput = await ionInput.getInputElement();
```

`ion-input` is now the form control instead of its native `<input>`. `form.elements` returns the `ion-input` element under its `name`, and selectors that reached the native input from the form, such as `form input` or `form input:invalid`, no longer match it. Use `ion-input` and its `:invalid` state instead:

```diff
- const field = form.querySelector('input[name="email"]');
+ const field = form.elements.namedItem('email');
```

```diff
-form input:invalid { }
+form ion-input:invalid { }
```

`form.elements` finds `ion-input` only through its `name` attribute. A `name` set as a property, such as Angular's `[name]` or Vue's `:name` binding, is still used for the form data, but `form.elements.namedItem()` does not return the element.

Any value of a boolean attribute on `ion-input` now turns it on, including `"false"`. This applies to `autocorrect`, `autofocus`, `clear-input`, `clear-on-edit`, `counter`, `disabled`, `multiple`, `readonly`, `required` and `spellcheck`. For example, `disabled="false"` disables the input and leaves its value out of the form data, and `spellcheck="false"` turns spell checking on. To turn one off, remove the attribute or set the property instead:

```diff
- <ion-input disabled="false" spellcheck="false"></ion-input>
+ <ion-input></ion-input>

- <ion-input [attr.disabled]="isDisabled"></ion-input>
+ <ion-input [disabled]="isDisabled"></ion-input>
```

Calling `focus()` on the `ion-input` element now focuses the native input and passes along focus options such as `preventScroll`.

When a label is passed to the `label` slot, `ion-input` no longer assigns an `id` to the slotted element or references it with `aria-labelledby`. The text of the slotted label is set as the `aria-label` of the native input instead. Hidden content is left out, and an `aria-label` on the slotted label or an element inside it is used in place of that element's text.

Firefox's password manager does not fully support inputs inside a shadow root (see [Firefox bug 1629226](https://bugzilla.mozilla.org/show_bug.cgi?id=1629226)). A saved login is only offered in an `ion-input` with `type="password"`, not in the username field, and only the password is filled. Credentials entered in `ion-input` are not offered to be saved. Chrome and Safari are not affected.

<h4 id="version-10x-input-otp">Input Otp</h4>

Converted `ion-input-otp` to use [Shadow DOM](https://developer.mozilla.org/en-US/docs/Web/Web_Components/Using_shadow_DOM).

If you were targeting the internals of `ion-input-otp` in your CSS, you will need to target the `group`, `container`, `native`, `separator` or `description` [Shadow Parts](https://ionicframework.com/docs/theming/css-shadow-parts) instead, or use the provided CSS Variables.

<h4 id="version-10x-item-sliding">Item Sliding</h4>

Inside an `ion-list`, `role="listitem"` is now set on `ion-item-sliding` instead of the `ion-item` inside it, so that the item and its options are announced as one list item.

If you were targeting `ion-item[role="listitem"]` inside an `ion-item-sliding`, target the `ion-item-sliding` instead. An `aria-label` that names the list item should be set on the `ion-item-sliding`.

<h4 id="version-10x-label">Label</h4>

Converted `ion-label` to use [Shadow DOM](https://developer.mozilla.org/en-US/docs/Web/Web_Components/Using_shadow_DOM).

`ion-label` does not render any internal elements, so there are no Shadow Parts to target. However, the following changes may affect existing styles:

- The default heading (`h1` - `h6`) and paragraph (`p`) styles now only apply to elements that are direct children of `ion-label`. Headings and paragraphs nested inside another element, such as `ion-text`, no longer receive the label styles, and nested headings receive the global typography styles instead. To color the label text and headings, set the `color` property on `ion-label`. To color a paragraph or only part of the label, move `ion-text` inside the heading or paragraph:

  ```diff
  <ion-label>
  - <ion-text color="primary">
  -   <h3>Title</h3>
  - </ion-text>
  + <h3><ion-text color="primary">Title</ion-text></h3>
    <p>Description</p>
  </ion-label>
  ```
- Global element styles for headings and paragraphs, such as `h2 { font-size: 20px; }`, now take precedence over the default label styles for those elements. Previously, the label styles took precedence. To keep the label styles, scope the global styles so they do not match elements inside `ion-label`.

  ```diff
  - h2 {
  + h2:not(ion-label > h2) {
      font-size: 20px;
    }
  ```

  The `:not()` selector increases the specificity of the global style. To keep the original specificity, wrap the exclusion in `:where()`:

  ```css
  h2:where(:not(ion-label > h2)) {
    font-size: 20px;
  }
  ```

  Complex selectors inside `:not()` require Chrome 88+, Firefox 84+ and Safari 9+, and `:where()` requires Chrome 88+, Firefox 78+ and Safari 14+.

  This includes CSS resets such as Tailwind's Preflight and Bootstrap's Reboot. In v9, these resets did not change the headings and paragraphs inside `ion-label`, because the label styles took precedence. In v10, the reset takes precedence, so label headings and paragraphs lose their margins and use the reset's font size and weight. For example, with Tailwind's Preflight, `md` label headings render at `16px` with no margins instead of `24px`, `16px` and `14px`, and with Bootstrap's Reboot they render at `40px`, `32px` and `28px`.

  A reset from a third-party stylesheet cannot be scoped, so restore the label styles with app styles that target the headings and paragraphs inside `ion-label`. These take precedence over the reset:

  ```css
  ion-label > h2 {
    margin: 2px 0;

    font-size: 1rem;
    font-weight: normal;

    line-height: 1.2;
  }
  ```

  The default values for each heading, paragraph and mode are in [`label.scss`](https://github.com/ionic-team/ionic-framework/blob/main/core/src/components/label/label.scss), [`label.ios.scss`](https://github.com/ionic-team/ionic-framework/blob/main/core/src/components/label/label.ios.scss) and [`label.md.scss`](https://github.com/ionic-team/ionic-framework/blob/main/core/src/components/label/label.md.scss).
- The global typography styles in `typography.css` no longer apply to headings that are direct children of `ion-label`. These headings are styled by `ion-label` instead.
- App styles that target `ion-label` directly now take precedence over the default `ion-label` styles. For example, a class that sets `color` on an `ion-label` inside of an `ion-item` previously had no effect because the label applied `var(--color)`, and it now changes the label color. Remove these styles if they are no longer wanted, or use the `--color` CSS variable to set the color of a label inside of an item.
- Stacked and floating labels in an item with the `ion-invalid` and `ion-touched` classes no longer use the `--highlight-color-invalid` CSS variable in `md` mode. This only changes apps that set `--highlight-color-invalid` on `ion-item` or one of its ancestors. To keep the invalid color, add the following styles:

  ```css
  ion-item.md.ion-invalid.ion-touched ion-label.label-stacked:not(.ion-color),
  ion-item.md.ion-invalid.ion-touched ion-label.label-floating:not(.ion-color) {
    color: var(--highlight-color-invalid);
  }
  ```

<h4 id="version-10x-nav-link">Nav Link</h4>

Converted `ion-nav-link` to use [Shadow DOM](https://developer.mozilla.org/en-US/docs/Web/Web_Components/Using_shadow_DOM).

`ion-nav-link` does not render any internal elements, so there are no Shadow Parts to target. Content placed inside of `ion-nav-link` is rendered through a default slot and stays in the light DOM, so existing markup, click behavior and styles targeting that content do not need to change.

<h4 id="version-10x-radio-group">Radio Group</h4>

Converted `ion-radio-group` to use [Shadow DOM](https://developer.mozilla.org/en-US/docs/Web/Web_Components/Using_shadow_DOM).

If you were targeting the internals of `ion-radio-group` in your CSS, you will need to target the `supporting-text`, `helper-text` or `error-text` [Shadow Parts](https://ionicframework.com/docs/theming/css-shadow-parts) instead, or use the provided CSS Variables.

Additionally, the `radio-group-wrapper` div element has been removed, causing slotted elements to be direct children of the `ion-radio-group`.

<h4 id="version-10x-refresher">Refresher</h4>

- The deprecated `ionStart` event has been removed. Use the `ionPullStart` event instead, which is emitted at the same point in the pull gesture.

<h4 id="version-10x-route">Route</h4>

Converted `ion-route` to use [Shadow DOM](https://developer.mozilla.org/en-US/docs/Web/Web_Components/Using_shadow_DOM).

`ion-route` does not render any internal elements, so there are no Shadow Parts to target. Nested `ion-route` elements are still read by `ion-router` from the light DOM, so route definitions do not need to change. Any other content placed inside of `ion-route` is no longer part of the rendered tree.

<h4 id="version-10x-route-redirect">Route Redirect</h4>

Converted `ion-route-redirect` to use [Shadow DOM](https://developer.mozilla.org/en-US/docs/Web/Web_Components/Using_shadow_DOM).

`ion-route-redirect` does not render any internal elements, so there are no Shadow Parts to target. Redirect definitions do not need to change. Any content placed inside of `ion-route-redirect` is no longer part of the rendered tree.

<h4 id="version-10x-searchbar">Searchbar</h4>

Converted `ion-searchbar` to use [Shadow DOM](https://developer.mozilla.org/en-US/docs/Web/Web_Components/Using_shadow_DOM).

If you were targeting the internals of `ion-searchbar` in your CSS, you will need to target the `container`, `native`, `search-icon`, `clear-button`, or `cancel-button` [Shadow Parts](https://ionicframework.com/docs/theming/css-shadow-parts) instead, or use the provided CSS Variables.

```diff
-ion-searchbar .searchbar-input-container { }
+ion-searchbar::part(container) { }

-ion-searchbar input { }
+ion-searchbar::part(native) { }

-ion-searchbar .searchbar-search-icon { }
+ion-searchbar::part(search-icon) { }

-ion-searchbar .searchbar-clear-button { }
+ion-searchbar::part(clear-button) { }

-ion-searchbar .searchbar-cancel-button { }
+ion-searchbar::part(cancel-button) { }
```

The clear icon does not have a Shadow Part of its own. Its color can be changed through the `clear-button` part or the `--clear-button-color` CSS variable, but its size can no longer be changed in the `ios` and `md` themes.

The native `<input>` is no longer reachable with DOM queries such as `querySelector`. Use the `getInputElement()` method to access it instead:

```diff
- const nativeInput = ionSearchbar.querySelector('input');
+ const nativeInput = await ionSearchbar.getInputElement();
```

`ion-searchbar` is now the form control instead of its native `<input>`. `form.elements` returns the `ion-searchbar` element under its `name`, and selectors that reached the native input from the form, such as `form input`, no longer match it:

```diff
- const field = form.querySelector('input[name="search"]');
+ const field = form.elements.namedItem('search');
```

`form.elements` finds `ion-searchbar` only through its `name` attribute. A `name` set as a property, such as Angular's `[name]` or Vue's `:name` binding, is still used for the form data, but `form.elements.namedItem()` does not return the element.

Any value of a boolean attribute on `ion-searchbar` now turns it on, including `"false"`. This applies to `animated`, `autocorrect`, `disabled` and `spellcheck`. For example, `disabled="false"` disables the searchbar and leaves its value out of the form data, and `spellcheck="false"` turns spell checking on. To turn one off, remove the attribute or set the property instead:

```diff
- <ion-searchbar disabled="false" spellcheck="false"></ion-searchbar>
+ <ion-searchbar></ion-searchbar>

- <ion-searchbar [attr.disabled]="isDisabled"></ion-searchbar>
+ <ion-searchbar [disabled]="isDisabled"></ion-searchbar>
```

The native `search` and `change` events of the `<input>` no longer reach `ion-searchbar` or its ancestors. Listen for `ionChange` instead of `change`. To respond to the keyboard's search key, listen for a `keydown` of Enter on the searchbar, which fires with or without a `<form>`. Skip the Enter that confirms an IME composition, which Safari reports with `keyCode` 229 instead of `isComposing`:

```diff
- ionSearchbar.addEventListener('change', onChange);
+ ionSearchbar.addEventListener('ionChange', onChange);

- ionSearchbar.addEventListener('search', onSearch);
+ ionSearchbar.addEventListener('keydown', (ev) => {
+   if (ev.key === 'Enter' && !ev.isComposing && ev.keyCode !== 229) {
+     onSearch();
+   }
+ });
```

A searchbar inside a `<form>` also submits the form when Enter is pressed, following the native implicit submission rules. The form's `submit` event does not fire when the form's submit button is disabled, when the form has no submit button and another text field such as an `ion-input`, or when a field fails a constraint such as `minlength`.

Placing `ion-searchbar` in a `<form>` with an `action` no longer shows the search key on the iOS keyboard, because the native input inside the shadow root has no form of its own. Set `enterkeyhint="search"` on the searchbar instead:

```diff
  <form action=".">
-   <ion-searchbar></ion-searchbar>
+   <ion-searchbar enterkeyhint="search"></ion-searchbar>
  </form>
```

Calling `focus()` on the `ion-searchbar` element now focuses the native input and passes along focus options such as `preventScroll`.

<h4 id="version-10x-select">Select</h4>

- `ion-select` no longer receives the `ion-focused` class when it is focused with the keyboard. Use the `has-focus` class instead, which is added whenever the select is focused, by keyboard or pointer, matching `ion-input` and `ion-textarea`:

  ```diff
  - ion-select.ion-focused {
  -   --border-color: red;
  - }
  + ion-select.has-focus {
  +   --border-color: red;
  + }
  ```

<h4 id="version-10x-textarea">Textarea</h4>

Converted `ion-textarea` to use [Shadow DOM](https://developer.mozilla.org/en-US/docs/Web/Web_Components/Using_shadow_DOM).

If you were targeting the internals of `ion-textarea` in your CSS, you will need to target the `wrapper`, `container`, `label`, `native`, `supporting-text`, `helper-text`, `error-text`, `counter`, `bottom`, `start`, `control`, or `end` [Shadow Parts](https://ionicframework.com/docs/theming/css-shadow-parts) instead, or use the provided CSS Variables.

The internal wrappers that Ionic 9 introduced are no longer reachable as descendants. Slotted content stays in the light DOM, so it is still reachable directly:

```diff
-ion-textarea .textarea-control .native-wrapper { }
+ion-textarea::part(container) { }

-ion-textarea .textarea-start [slot="start"] { }
+ion-textarea [slot="start"] { }

-ion-textarea .textarea-end [slot="end"] { }
+ion-textarea [slot="end"] { }
```

To style the wrappers themselves rather than the slotted content, use `ion-textarea::part(start)` and `ion-textarea::part(end)`.

Any value of a boolean attribute on `ion-textarea` now turns it on, including `"false"`. This applies to `auto-grow`, `autofocus`, `clear-on-edit`, `counter`, `disabled`, `readonly`, `required` and `spellcheck`. For example, `disabled="false"` disables the textarea and leaves its value out of the form data, and `spellcheck="false"` turns spell checking on. To turn one off, remove the attribute or set the property instead:

```diff
- <ion-textarea disabled="false" spellcheck="false"></ion-textarea>
+ <ion-textarea></ion-textarea>

- <ion-textarea [attr.disabled]="isDisabled"></ion-textarea>
+ <ion-textarea [disabled]="isDisabled"></ion-textarea>
```

<h2 id="version-10x-framework-specific">Framework Specific</h2>

<h4 id="version-10x-angular">Angular</h4>

**Boolean Inputs Are Type Checked**

Boolean inputs now declare an input transform, so attribute presence is an explicitly supported way to set them:

```html
<!-- Both set `button` to `true` -->
<ion-item button></ion-item>
<ion-item [button]="true"></ion-item>
```

Declaring the transform also makes Angular type check these inputs, which it did not do before. The generated proxies declare no class fields, so Angular had nothing to check a binding against and accepted any value. Bindings that pass a value outside `boolean | string | null | undefined` now fail to compile. The common case is a truthiness binding:

```diff
- <ion-item [button]="items.length"></ion-item>
+ <ion-item [button]="items.length > 0"></ion-item>
```

```
error TS2322: Type 'number' is not assignable to type 'string | boolean | null | undefined'.
```

Coerce the expression to a boolean, with an explicit comparison or `!!value`. Bindings that already pass a boolean, a string, `null` or `undefined` are unaffected.

Coercion also moves from Stencil to Angular, which changes the result for numbers. `0` and `NaN` previously became `false` and now become `true`, matching Angular's own `booleanAttribute`. An app without `strictTemplates` gets no compile error for the binding above, so an empty list now renders the item as tappable rather than plain. Coercing the expression fixes both the type error and the runtime change.
