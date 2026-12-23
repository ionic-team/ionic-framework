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
- [Global Styles](#version-10x-global-styles)
- [Components](#version-10x-components)
  - [Accordion](#version-10x-accordion)
  - [Avatar](#version-10x-avatar)
  - [Backdrop](#version-10x-backdrop)
  - [Button](#version-10x-button)
  - [Card](#version-10x-card)
  - [Checkbox](#version-10x-checkbox)
  - [Chip](#version-10x-chip)
  - [Col](#version-10x-col)
  - [Content](#version-10x-content)
  - [Datetime](#version-10x-datetime)
  - [Grid](#version-10x-grid)
  - [Image](#version-10x-image)
  - [Input](#version-10x-input)
  - [Input Otp](#version-10x-input-otp)
  - [Item](#version-10x-item)
  - [Item Divider](#version-10x-item-divider)
  - [Item Sliding](#version-10x-item-sliding)
  - [Label](#version-10x-label)
  - [Menu Toggle](#version-10x-menu-toggle)
  - [Nav Link](#version-10x-nav-link)
  - [Note](#version-10x-note)
  - [Radio Group](#version-10x-radio-group)
  - [Refresher](#version-10x-refresher)
  - [Ripple Effect](#version-10x-ripple-effect)
  - [Route](#version-10x-route)
  - [Route Redirect](#version-10x-route-redirect)
  - [Router Link](#version-10x-router-link)
  - [Row](#version-10x-row)
  - [Select](#version-10x-select)
  - [Skeleton Text](#version-10x-skeleton-text)
  - [Spinner](#version-10x-spinner)
  - [Split Pane](#version-10x-split-pane)
  - [Text](#version-10x-text)
  - [Textarea](#version-10x-textarea)
  - [Thumbnail](#version-10x-thumbnail)
  - [Title](#version-10x-title)
  - [Toolbar](#version-10x-toolbar)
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

<h2 id="version-10x-global-styles">Global Styles</h2>

<h4 id="version-10x-color-steps">Color Steps</h4>

- The deprecated color step CSS variables, `--ion-color-step-[number]`, have been removed and should be replaced with either `--ion-background-color-step-[number]` or `--ion-text-color-step-[number]` depending on the specific use case, as outlined in the [migration guide](https://ionicframework.com/docs/updating/8-0#step-color-tokens).

<h2 id="version-10x-components">Components</h2>

<h4 id="version-10x-accordion">Accordion</h4>

- In the ios theme, the line above the header of an accordion that follows an expanded one is drawn by the accordion instead of a border on the header item. It uses `--ion-item-border-color`, or `--ion-border-color` when that isn't set, and the shade of the header item's `color` when it has one. `--border-color` on the header item no longer changes its color.

<h4 id="version-10x-avatar">Avatar</h4>

The following breaking changes apply to `ion-avatar`:

1. `--border-radius` has been replaced. <sup>[1](#version-10x-avatar-replaced-css-variables)</sup>
2. In the `md` and `ios` themes, an avatar without a `size` is now smaller. <sup>[2](#version-10x-avatar-default-size)</sup>
3. In the `md` and `ios` themes, initials and icons are now centered in the avatar. <sup>[3](#version-10x-avatar-centered-content)</sup>
4. In the `md` and `ios` themes, an `ion-badge` without a `vertical` position now sits on the top corner of the avatar. <sup>[4](#version-10x-avatar-badge-position)</sup>
5. In the `md` and `ios` themes, initials, icons and images now have a primary background, and the size of initials and icons follows the avatar's `size`. <sup>[5](#version-10x-avatar-initials-icons)</sup>
6. Mode classes (`ion-avatar.md`, `ion-avatar.ios`) are no longer supported. <sup>[6](#version-10x-avatar-mode-classes)</sup>

<h5 id="version-10x-avatar-replaced-css-variables">Replaced CSS variables</h5>

Use the new token structure for global styles, or the corresponding CSS variable for component-specific overrides. Replace `<shape>` with `round`, `soft` or `rectangular`; an avatar without a `shape` is `round`.

| Old (9.x) | New token (global) | New CSS variable (component-specific) |
|---|---|---|
| `--border-radius` | `IonAvatar.shape.<shape>.border.radius` | `--ion-avatar-shape-<shape>-border-radius` |

<h5 id="version-10x-avatar-default-size">Default size</h5>

The `size` property now applies in every theme, and an avatar without one is `medium`. In the `md` theme, `medium` is `40px` instead of `64px`, the size of a list avatar in the Material Design 2 guidelines. In the `ios` theme, it is `36px` instead of `48px`, the size of a circular image in the iOS guidelines. To revert to the previous appearance, set `IonAvatar.size.medium.width` and `IonAvatar.size.medium.height` to `64px` in `md` or `48px` in `ios` for global styles, or `--ion-avatar-size-medium-width` and `--ion-avatar-size-medium-height` for component-specific styles.

An avatar inside `ion-item` keeps the size the item gives it.

<h5 id="version-10x-avatar-centered-content">Centered content</h5>

In the `md` and `ios` themes, initials and an `ion-icon` are now centered in the avatar, as in the `ionic` theme, instead of sitting in its top left corner, or top right in right-to-left. An avatar with an image looks the same. To revert to the previous appearance, set `display: block` on `ion-avatar`.

<h5 id="version-10x-avatar-badge-position">Badge position</h5>

In the `md` and `ios` themes, an `ion-badge` in an avatar without a `vertical` position now overlays the top corner of the avatar, as a badge with `vertical="top"` does, instead of sitting next to the avatar's content. To revert to the previous appearance, set `position: static` on the `ion-badge`.

<h5 id="version-10x-avatar-initials-icons">Initials, icons and images</h5>

In the `md` and `ios` themes, an avatar with initials or an `ion-icon` now has the primary color as its background and the primary contrast color for its content, as the monogram avatar does in the Material Design 2 guidelines, instead of no background and the inherited text color. An avatar with an image shows the same background while the image loads, when it fails to load, and through any transparent parts of the image. The font size, font weight, letter spacing, line height and icon size for each `size` are now set instead of inherited. A `medium` avatar's initials are `20px` with a `32px` line height in the `md` theme, and `17px` with a `22px` line height in the `ios` theme, both with a `500` weight and the letter spacing of their text style (`0.0125em` in `md`, `-0.026em` in `ios`). To revert to the previous appearance, set `IonAvatar.background` to `transparent`, and `IonAvatar.color` and each size's `IonAvatar.size.<size>.initials.font.size`, `IonAvatar.size.<size>.initials.font.weight`, `IonAvatar.size.<size>.initials.letterSpacing`, `IonAvatar.size.<size>.initials.line.height` and `IonAvatar.size.<size>.icon.font.size` to `inherit` for global styles, or the matching `--ion-avatar-*` variables for component-specific styles.

<h5 id="version-10x-avatar-mode-classes">Mode classes</h5>

Remove any instances that target the mode classes: `ion-avatar.md`, `ion-avatar.ios`.

<h4 id="version-10x-backdrop">Backdrop</h4>

The following breaking changes apply to `ion-backdrop`:

1. The `--ion-backdrop-color` global variable has been replaced. <sup>[1](#version-10x-backdrop-replaced-css-variables)</sup>
2. Mode classes (`ion-backdrop.md`, `ion-backdrop.ios`) are no longer supported. <sup>[2](#version-10x-backdrop-mode-classes)</sup>

<h5 id="version-10x-backdrop-replaced-css-variables">Replaced CSS variables</h5>

Use the new token structure for global styles, or the corresponding CSS variable for component-specific overrides:

| Old (9.x) | New token (global) | New CSS variable (component-specific) |
|---|---|---|
| `--ion-backdrop-color` | `IonBackdrop.background` | `--ion-backdrop-background` |

> [!NOTE]
> `--ion-backdrop-color` was set on `:root`, and `--ion-backdrop-background` has no effect there. Set it on the backdrop of each overlay instead: the `ion-backdrop` inside alert, action sheet and loading (`ion-alert ion-backdrop`), and the `backdrop` part for menu, modal and popover (`ion-modal::part(backdrop)`).

<h5 id="version-10x-backdrop-mode-classes">Mode classes</h5>

Remove any instances that target the mode classes: `ion-backdrop.md`, `ion-backdrop.ios`.

<h4 id="version-10x-button">Button</h4>

The following breaking changes apply to `ion-button`:

1. The `border-radius` of the `ios` button is now `6px` at every size, instead of `6px`, `14px` and `16px` for the small, default and large sizes, following the iOS guidelines. To revert to the previous appearance, set `IonButton.shape.soft.border.radius` for global styles or `--ion-button-shape-soft-border-radius` for component-specific styles to `14px`. The token has no size, so scope the CSS variable by size class for small and large buttons, for example `ion-button.button-size-small { --ion-button-shape-soft-border-radius: 6px; }` and `16px` for `.button-size-large`. The size class also covers buttons without a `size` that render small, such as buttons inside an `ion-item`.
2. Icon-only buttons in the `start` and `end` slots of `ion-input`, `ion-select` and `ion-textarea` now follow the button's `shape` instead of always being circles. Set the `shape` to `"round"` to keep them circular.
3. The font size of `clear` buttons in the `ios` theme now matches the other fills at each size, instead of `17px` at the default size. To keep the previous size, set `--ion-button-size-medium-font-size` to `17px` on those buttons.
4. The `ios` button is now `28px`, `34px` and `50px` tall at the small, default and large sizes, with less padding, following the iOS guidelines. To revert to the previous appearance, set `IonButton.size.<size>.min.height` for global styles or `--ion-button-size-<size>-min-height` for component-specific styles to `2.1em`, `3.1em` and `3.1em`, and the padding (`IonButton.size.<size>.padding` or `--ion-button-size-<size>-padding-*`) to `4px 0.9em`, `13px 1em` and `17px 1em`, along with the previous font sizes from [item 9](#version-10x-button-ios-17).
5. Icon-only buttons are now squares as tall as a text button of the same size. In `md`, this makes them a few pixels smaller at the small and default sizes and larger at the large size. To change their size, set the size's `min.height` as described above.
6. In `md`, the focus and hover tint of `outline` and `clear` buttons in an `ion-buttons` inside a toolbar uses the text color (`--ion-text-color`), so it no longer follows a custom toolbar color such as `--ion-toolbar-color` or the toolbar's `--color`. To match a custom toolbar color, set `IonToolbar.default.IonButtons.IonButton.hue.bold.<fill>.focus.background` and `.hover.background` for global styles, or `--ion-button-hue-bold-<fill>-focus-background` and `--ion-button-hue-bold-<fill>-hover-background` for component-specific styles, using the color at `0.12` for focus and `0.04` for hover. For example, `ion-toolbar.my-toolbar ion-buttons ion-button { --ion-button-hue-bold-clear-focus-background: rgba(255, 105, 180, 0.12); }`.
7. In `md`, buttons in an `ion-buttons` outside a toolbar now match standalone buttons. `solid` buttons use the primary color and a box shadow instead of the toolbar's dark colors with no shadow, and `outline` and `clear` buttons use the primary color instead of the text color. To keep the previous appearance, set the following on those buttons:

   ~~~css
   ion-buttons.my-buttons ion-button {
     --ion-button-hue-bold-solid-default-background: var(--ion-toolbar-color, var(--ion-text-color, #424242));
     --ion-button-hue-bold-solid-default-color: var(--ion-toolbar-background, var(--ion-background-color, #fff));
     --ion-button-hue-bold-solid-default-box-shadow: none;
     --ion-button-hue-bold-solid-activated-box-shadow: none;
     --ion-button-hue-bold-solid-hover-box-shadow: none;
     --ion-button-hue-bold-solid-focus-box-shadow: none;
     --ion-button-hue-bold-solid-hover-background: linear-gradient(rgba(var(--ion-background-color-rgb, 255, 255, 255), 0.08), rgba(var(--ion-background-color-rgb, 255, 255, 255), 0.08)) var(--ion-button-hue-bold-solid-default-background);
     --ion-button-hue-bold-solid-focus-background: linear-gradient(rgba(var(--ion-background-color-rgb, 255, 255, 255), 0.24), rgba(var(--ion-background-color-rgb, 255, 255, 255), 0.24)) var(--ion-button-hue-bold-solid-default-background);
     --ion-button-hue-bold-solid-hover-color: var(--ion-button-hue-bold-solid-default-color);
     --ion-button-hue-bold-solid-focus-color: var(--ion-button-hue-bold-solid-default-color);

     --ion-button-hue-bold-outline-default-color: currentColor;
     --ion-button-hue-bold-outline-default-border-color: currentColor;
     --ion-button-hue-bold-outline-hover-color: currentColor;
     --ion-button-hue-bold-outline-focus-color: currentColor;
     --ion-button-hue-bold-outline-hover-background: rgba(var(--ion-text-color-rgb, 0, 0, 0), 0.04);
     --ion-button-hue-bold-outline-focus-background: rgba(var(--ion-text-color-rgb, 0, 0, 0), 0.12);

     --ion-button-hue-bold-clear-default-color: currentColor;
     --ion-button-hue-bold-clear-hover-color: currentColor;
     --ion-button-hue-bold-clear-focus-color: currentColor;
     --ion-button-hue-bold-clear-hover-background: rgba(var(--ion-text-color-rgb, 0, 0, 0), 0.04);
     --ion-button-hue-bold-clear-focus-background: rgba(var(--ion-text-color-rgb, 0, 0, 0), 0.12);
   }
   ~~~
8. Spinners in the `start` and `end` slots of `ios` and `md` buttons are now spaced from the label like icons. To remove the space, set `IonButton.size.<size>.spinner.leading.margin` and `IonButton.size.<size>.spinner.trailing.margin` for global styles, or `--ion-button-size-<size>-spinner-leading-margin-*` and `--ion-button-size-<size>-spinner-trailing-margin-*` for component-specific styles, to `0`.
9. The `md` button follows Material Design 2 for its spacing, outline, elevation and disabled state. <sup>[9](#version-10x-button-md-material-design-2)</sup>
10. The `ios` button follows iOS 17 for its font, icons and disabled state. <sup>[10](#version-10x-button-ios-17)</sup>
11. A badge without a `vertical` position now has a gap between it and the label, and no longer makes the button taller than its `min.height`. To remove the gap, set `IonButton.size.<size>.badge.trailing.margin.start` for global styles or `--ion-button-size-<size>-badge-trailing-margin-start` for component-specific styles to `0`. For a badge in the `start` slot, use `badge.leading.margin.end` instead. A button with a badge also now has `position: relative` and `z-index: 1`, so a badge that overflows the button stays above the elements next to it. This can change how the button layers with nearby positioned elements, such as one without a `z-index`. To restore the previous layering, set `position: static` and `z-index: auto` on the button.
12. A button with an icon in the `icon-only` slot now shows only that icon and any badge with a `vertical` position. Text, elements in the `start` and `end` slots, and other content are hidden. Text and elements without a slot are only visually hidden, so they still name the button for assistive technology. To keep a badge visible, set its `vertical` property to `"top"` or `"bottom"`. To show other content, remove the `icon-only` slot and use the `start` or `end` slot for the icon.
13. The text of `outline` buttons in `md` and `ios` now uses the color's darker `foreground` variant instead of `base`, matching `clear` buttons, since it sits on the page rather than on a fill of the color. In `ios`, `clear` buttons with a `color` also keep `foreground` on hover and focus. To revert, set `IonButton.hue.bold.outline.<state>.color` (`.semantic.<state>.color` with a `color`) for global styles or `--ion-button-hue-bold-outline-<state>-color` (`--ion-button-hue-bold-outline-semantic-<state>-color`) for component-specific styles to the color's `base`. For `ios` `clear` buttons with a `color`, set `IonButton.hue.bold.clear.semantic.<state>.color` or `--ion-button-hue-bold-clear-semantic-<state>-color` for `hover` and `focus` to the color's `base` as well.
14. CSS variables have been replaced. <sup>[14](#version-10x-button-replaced-css-variables)</sup>
15. `--padding-*` CSS variables are no longer part of the documented public API (but remain functional). <sup>[15](#version-10x-button-padding-variables)</sup>
16. The fill, size, shape and expand classes have been renamed. <sup>[16](#version-10x-button-renamed-classes)</sup>
17. The `default` size has been deprecated. <sup>[17](#version-10x-button-deprecated-default-size)</sup>
18. Mode classes (`ion-button.md`, `ion-button.ios`) are no longer supported. <sup>[18](#version-10x-button-mode-classes)</sup>
19. `round` buttons no longer have extra horizontal padding. <sup>[19](#version-10x-button-round-padding)</sup>
20. The `default` fill has been deprecated. <sup>[20](#version-10x-button-deprecated-default-fill)</sup>
21. The `in-toolbar` and `in-toolbar-color` classes have been removed. <sup>[21](#version-10x-button-toolbar-classes)</sup>

<h5 id="version-10x-button-md-material-design-2">Material Design 2 in <code>md</code></h5>

The `md` button now uses the Material Design 2 values below. To keep a previous value, set the token for global styles, or the matching `--ion-button-*` CSS variable for component-specific styles. Replace `<fill>` with `solid`, `outline` or `clear`, and `<size>` with `small`, `medium` or `large`.

| Property | Previous | New | Token |
|---|---|---|---|
| Horizontal padding | `1.1em` at the default size, the same for every fill | `1.1429em` (`16px`) at the default size. At every size, `outline` is `1px` less to count its border, and `clear` is half | `IonButton.size.<size>.padding.start` and `.end`, or `IonButton.size.<size>.<fill>.padding` for one fill |
| Min width at the default size | none | `64px` | `IonButton.size.medium.min.width` |
| Letter spacing | `0.06em` | `0.0893em` | `IonButton.letter.spacing` |
| Icon size | `1.35em` | `1.2857em` (`18px` at the default size) | `IonButton.size.<size>.icon.font.size` |
| Gap between icon and label | `0.3em` | `0.4444em` (`8px` at the default size) | `IonButton.size.<size>.icon.leading.margin.end` and `.trailing.margin.start` |
| Spinner in a button | the spinner's own size (`28px` by default) | `1.2857em` by default (`18px` at the default size), with the other spinner sizes in their usual ratio to it | `IonButton.size.<size>.spinner.size.<spinner size>.width` and `.height` |
| Outline border | `2px`, the button's color, or the toolbar's color in a toolbar | `1px`, the text color at `12%`, in toolbars too | `IonButton.hue.bold.outline.default.border.width` and `.color` (`.semantic.default.border.color` with a `color`) |
| Solid elevation on hover and focus | the resting elevation | elevation 4 | `IonButton.hue.bold.solid.hover.box.shadow` and `.focus.box.shadow` |
| Disabled | the whole button at `0.5` opacity | `38%` text color, a `12%` container and no elevation | `IonButton.hue.bold.<fill>.disabled.opacity`, `.color`, `.background` and `.box.shadow` (`.semantic.disabled.color` and `.background` with a `color`) |
| Pressed ripple | `16%` | `24%` on solid, `12%` on outline and clear | `IonButton.hue.bold.<fill>.rippleEffect.opacity` (`.semantic.rippleEffect.opacity` with a `color`) |

Buttons in toolbars keep their previous colors when disabled. Buttons in `ion-buttons` also have no min width, and inside a toolbar no elevation on hover or focus. In a toolbar with a `color`, an outline button with its own `color` keeps the standalone border, the page's text color at `12%`, since its color replaces the toolbar's.

<h5 id="version-10x-button-ios-17">iOS 17 in <code>ios</code></h5>

The `ios` button now uses the iOS 17 values below. To keep a previous value, set the token for global styles, or the matching `--ion-button-*` CSS variable for component-specific styles. Replace `<fill>` with `solid`, `outline` or `clear`, and `<size>` with `small`, `medium` or `large`. Values in `em` are relative to the font size, so reverting the font size also needs the previous `em` values.

| Property | Previous | New | Token |
|---|---|---|---|
| Font size | `13px`, `16px` and `20px` | `15px`, `17px` and `17px` | `IonButton.size.<size>.font.size` |
| Font weight of solid and outline | `500` | `400` | `IonButton.hue.bold.<fill>.default.font.weight` |
| Horizontal padding | `0.77em`, `0.875em` and `1em` | `0.6667em`, `0.7059em` and `1.1765em` (`10px`, `12px` and `20px`, where medium was `14px`) | `IonButton.size.<size>.padding.start` and `.end` |
| Min height | `2.16em`, `2.125em` and `2.5em` | `1.8667em`, `2em` and `2.9412em` (same pixels at the new font size) | `IonButton.size.<size>.min.height` |
| Icon size next to a label | `1.35em` | `1.2em` | `IonButton.size.<size>.icon.font.size` |
| Icon spacing | `0.3em` into the padding and a `0.3em` gap | at the padding edge and a `4px` gap (`0.2222em` at small, `0.1961em` at medium and large) | `IonButton.size.<size>.icon.leading.margin` and `.trailing.margin` |
| Icon-only icon size | `1.308125em`, `1.125em` and `0.9em` | `1.1333em`, `1.0588em` and `1.0588em` (same pixels at the new font size) | `IonButton.size.<size>.iconOnly.icon.font.size` |
| Spinner in a button | the spinner's own size (`28px` by default) | `1.2em` by default (`20.4px` at the default size), with the other spinner sizes in their usual ratio to it | `IonButton.size.<size>.spinner.size.<spinner size>.width` and `.height` |
| Disabled | the whole button at `0.5` opacity | the text color at `25%`, which outline also uses for its border, and on solid, an `8%` container | `IonButton.hue.bold.<fill>.disabled.opacity`, `.color`, `.background` and `.border.color` (`.semantic.disabled.color`, `.background` and `.border.color` with a `color`) |

Buttons in toolbars keep their previous colors when disabled.

<h5 id="version-10x-button-replaced-css-variables">Replaced CSS variables</h5>

Use the new token structure for global styles, or the corresponding CSS variable for component-specific overrides. Replace `<fill>` with `solid`, `outline` or `clear`, and `<shape>` with `crisp`, `soft`, `round` or `rectangular`. Buttons with a `color` read the same tokens under `semantic`, for example `IonButton.hue.bold.solid.semantic.default.background`.

A CSS variable set on the button overrides the tokens of the component it sits in, such as `ion-toolbar` or `ion-datetime`, since their rules have the same specificity as `ion-button` alone. For example, `.my-button { --ion-button-hue-bold-solid-default-background: red; }` also applies to a button in a toolbar.

| Old (9.x) | New token (global) | New CSS variable (component-specific) |
|---|---|---|
| `--background` | `IonButton.hue.bold.<fill>.default.background` | `--ion-button-hue-bold-<fill>-default-background` |
| `--background-activated` | `IonButton.hue.bold.<fill>.activated.background` | `--ion-button-hue-bold-<fill>-activated-background` |
| `--background-focused` | `IonButton.hue.bold.<fill>.focus.background` | `--ion-button-hue-bold-<fill>-focus-background` |
| `--background-hover` | `IonButton.hue.bold.<fill>.hover.background` | `--ion-button-hue-bold-<fill>-hover-background` |
| `--border-color` | `IonButton.hue.bold.<fill>.default.border.color` | `--ion-button-hue-bold-<fill>-default-border-color` |
| `--border-radius` | `IonButton.shape.<shape>.border.radius` | `--ion-button-shape-<shape>-border-radius` |
| `--border-style` | `IonButton.hue.bold.<fill>.default.border.style` | `--ion-button-hue-bold-<fill>-default-border-style` |
| `--border-width` | `IonButton.hue.bold.<fill>.default.border.width` | `--ion-button-hue-bold-<fill>-default-border-width` |
| `--box-shadow` | `IonButton.hue.bold.<fill>.default.box.shadow` | `--ion-button-hue-bold-<fill>-default-box-shadow` |
| `--color` | `IonButton.hue.bold.<fill>.default.color` | `--ion-button-hue-bold-<fill>-default-color` |
| `--color-activated` | `IonButton.hue.bold.<fill>.activated.color` | `--ion-button-hue-bold-<fill>-activated-color` |
| `--color-focused` | `IonButton.hue.bold.<fill>.focus.color` | `--ion-button-hue-bold-<fill>-focus-color` |
| `--color-hover` | `IonButton.hue.bold.<fill>.hover.color` | `--ion-button-hue-bold-<fill>-hover-color` |
| `--ripple-color` | `IonButton.hue.bold.<fill>.rippleEffect.color` | `--ion-button-hue-bold-<fill>-ripple-effect-color` |
| `--transition` | `IonButton.transition` | `--ion-button-transition` |

> [!NOTE]
> `--background-activated-opacity`, `--background-focused-opacity` and `--background-hover-opacity` have been removed. A state's background now replaces the button's background instead of tinting it, so the opacity goes in the value itself. For a solid button, layer the tint over the base color, for example `linear-gradient(rgba(var(--ion-color-primary-contrast-rgb), 0.24), rgba(var(--ion-color-primary-contrast-rgb), 0.24)) var(--ion-color-primary)`. Outline and clear buttons have no background of their own, so the tint alone is enough, for example `rgba(var(--ion-color-primary-rgb), 0.12)`. States are also drawn on the native element itself, so styles targeting `::part(native)::after` no longer affect them.

> [!NOTE]
> `--opacity` has been removed with no replacement. Set `opacity` on `ion-button` instead.

<h5 id="version-10x-button-padding-variables">Padding variables</h5>

New code should use the token-based API. Replace `<size>` with `small`, `medium` or `large`, and use `iconOnly.padding` under the size for icon-only buttons:

| Old (9.x) | New token (global) | New CSS variable (component-specific) |
|---|---|---|
| `--padding-top` | `IonButton.size.<size>.padding.top` | `--ion-button-size-<size>-padding-top` |
| `--padding-end` | `IonButton.size.<size>.padding.end` | `--ion-button-size-<size>-padding-end` |
| `--padding-bottom` | `IonButton.size.<size>.padding.bottom` | `--ion-button-size-<size>-padding-bottom` |
| `--padding-start` | `IonButton.size.<size>.padding.start` | `--ion-button-size-<size>-padding-start` |

> [!NOTE]
> The `--padding-*` overrides and the `.ion-padding`, `.ion-padding-*` utility classes in `css/padding.scss` continue to work when set on the button itself: `ion-button` honors them ahead of the new tokens. They are no longer part of the documented public API (only `--ion-button-size-<size>-padding-*` is listed in `core/api.txt`), but existing usage will not break.

<h5 id="version-10x-button-renamed-classes">Renamed classes</h5>

Update any styles that target these classes:

| Old (9.x) | New |
|---|---|
| `.button-solid` | `.button-fill-solid` |
| `.button-outline` | `.button-fill-outline` |
| `.button-clear` | `.button-fill-clear` |
| `.button-small` | `.button-size-small` |
| `.button-default` | `.button-size-medium` for `size="default"`, `.button-fill-solid` for `fill="default"` |
| `.button-large` | `.button-size-large` |
| `.button-round` | `.button-shape-round` |
| `.button-block` | `.button-expand-block` |
| `.button-full` | `.button-expand-full` |

<h5 id="version-10x-button-deprecated-default-size">Deprecated <code>default</code> size</h5>

The `default` value of the `size` property is deprecated. It logs a warning and renders the same as `medium`. Use `size="medium"` instead.

<h5 id="version-10x-button-mode-classes">Mode classes</h5>

Remove any instances that target the mode classes: `ion-button.md`, `ion-button.ios`.

<h5 id="version-10x-button-round-padding">Round padding</h5>

In 9.x, `round` buttons had `0` vertical and `26px` horizontal padding: at every size in `ios`, and at the default size in `md`. Buttons now keep the padding of their size. To revert, set the padding on the `shape` attribute, since `md` buttons now render `.button-shape-round` by default:

```css
/* ios */
ion-button[shape="round"]:not(.button-has-icon-only) {
  --padding-top: 0;
  --padding-bottom: 0;
  --padding-start: 26px;
  --padding-end: 26px;
}

/* md */
ion-button[shape="round"]:not([size]):not(.button-has-icon-only) {
  --padding-top: 0;
  --padding-bottom: 0;
  --padding-start: 26px;
  --padding-end: 26px;
}
```

<h5 id="version-10x-button-deprecated-default-fill">Deprecated <code>default</code> fill</h5>

The `default` value of the `fill` property is deprecated. It logs a warning and renders the same as `solid`, including inside an `ion-buttons`, where a button without a `fill` renders `clear`. Use `fill="solid"` instead, or remove the `fill` property to keep the `clear` default inside an `ion-buttons`.

<h5 id="version-10x-button-toolbar-classes">Toolbar classes</h5>

`ion-button` no longer adds the `in-toolbar` and `in-toolbar-color` classes. Target the toolbar instead: replace `ion-button.in-toolbar` with `ion-toolbar ion-button`, and `ion-button.in-toolbar-color` with `ion-toolbar[color] ion-button`.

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

- Component CSS variables have been removed. The component now utilizes the centralized Ionic Theming system. Global updates should be managed via the theme tokens file, while component-specific overrides are handled through localized CSS variables.
   - `--color` is replaced by `IonChip.hue.bold.solid.default` for global styles and `--ion-chip-hue-bold-solid-default-color` for component-specific styles if the chip has a bold hue and solid fill.
   - `--color` is replaced by `IonChip.hue.bold.outline.default` for global styles and `--ion-chip-hue-bold-outline-default-color` for component-specific styles if the chip has a bold hue and outline fill.
   - `--color` is replaced by `IonChip.hue.subtle.solid.default` for global styles and `--ion-chip-hue-subtle-solid-default-color` for component-specific styles if the chip has a subtle hue and solid fill.
   - `--color` is replaced by `IonChip.hue.subtle.outline.default` for global styles and `--ion-chip-hue-subtle-outline-default-color` for component-specific styles if the chip has a subtle hue and outline fill.
- The `outline` property has been deprecated. To achieve an outlined chip, set the `fill` property to `"outline"`. The class `.chip-outline` has also been updated to `.chip-fill-outline` for clarity.
- Specific mode classes (e.g., `ion-chip.md`) are no longer supported. Style modifications based on the active theme must be implemented using theme tokens rather than direct class targeting.
- In the `md` theme, the chip now has a letter spacing of `0.0179em` (`0.25px` at `14px`), and the `large` chip a line height of `20px`, instead of inherited, in accordance with the Material Design 2 guidelines. To revert to the previous appearance, set `IonChip.size.large.letterSpacing` and `IonChip.size.large.line.height` to `inherit` for global styles, or `--ion-chip-size-large-letter-spacing` and `--ion-chip-size-large-line-height` for component-specific styles.
- In the `md` theme, a slotted `ion-icon` now has `4px` of space between it and the label instead of `8px`, in accordance with the Material Design 2 guidelines. To revert to the previous appearance, set `IonChip.icon.leading.margin.end` and `IonChip.icon.trailing.margin.start` to `8px` for global styles, or `--ion-chip-icon-leading-margin-end` and `--ion-chip-icon-trailing-margin-start` for component-specific styles.
- In the `md` theme, the border of an outline chip without a `color` is now `12%` of the text color instead of `32%`, in accordance with the Material Design 2 guidelines. To revert to the previous appearance, set `IonChip.hue.bold.outline.default.border.color` to `rgba(var(--ion-text-color-rgb, 0, 0, 0), 0.32)` for global styles, or `--ion-chip-hue-bold-outline-default-border-color` for component-specific styles.
- In the `md` theme, a focused chip without a `color` now has a background of `21%` of the text color instead of `16%`, or `10%` instead of `4%` with an outline fill, in accordance with the Material Design 2 guidelines. To revert to the previous appearance, set `IonChip.hue.bold.solid.focus.background` to `rgba(var(--ion-text-color-rgb, 0, 0, 0), 0.16)` and `IonChip.hue.bold.outline.focus.background` to `rgba(var(--ion-text-color-rgb, 0, 0, 0), 0.04)` for global styles, or `--ion-chip-hue-bold-solid-focus-background` and `--ion-chip-hue-bold-outline-focus-background` for component-specific styles.
- In the `md` theme, a pressed chip, with or without a `color`, now keeps its resting background under the ripple instead of darkening, or its hover background while hovered, in accordance with the Material Design 2 guidelines. To revert to the previous appearance, set these tokens for global styles, or the matching `--ion-chip-hue-*-activated-background` variables for component-specific styles:
  - `IonChip.hue.bold.solid.activated.background` to `rgba(var(--ion-text-color-rgb, 0, 0, 0), 0.2)`
  - `IonChip.hue.bold.outline.activated.background` to `rgba(var(--ion-text-color-rgb, 0, 0, 0), 0.08)`
  - `IonChip.hue.bold.solid.semantic.activated.background` and `IonChip.hue.bold.outline.semantic.activated.background` to `rgba(var(--ion-color-base-rgb), 0.16)`
- In the `md` theme, a disabled chip now has an opacity of `0.38` instead of `0.4`, in accordance with the Material Design 2 guidelines. To revert to the previous appearance, set `IonChip.state.disabled.opacity` to `0.4` for global styles, or `--ion-chip-state-disabled-opacity` for component-specific styles.
- In the `ios` theme, the chip is now `28px` tall instead of `32px`, with `4px` `10px` padding instead of `6px` `12px`, and its label is `15px` with a `20px` line height and `-0.016em` letter spacing instead of `14px` with inherited line height and letter spacing, in accordance with the iOS guidelines for small bezeled buttons. To revert to the previous appearance, set `IonChip.size.large.min.height` to `32px`, `IonChip.size.large.padding` to `6px` on the top and bottom and `12px` on the start and end, `IonChip.size.large.font.size` to `clamp(13px, 0.875rem, 22px)`, `IonChip.size.large.line.height` and `IonChip.size.large.letterSpacing` to `inherit`, `IonChip.size.large.icon.font.size` to `1.43em` for global styles, or the matching `--ion-chip-size-large-*` variables for component-specific styles.
- In the `md` and `ios` themes, a slotted `ion-avatar` takes its size from its own `size` property, scaled with the chip's text as before. An avatar without a `size` is now `40px` in `md` and `36px` in `ios` instead of `24px`. To keep the previous size, set `size="xsmall"` on the avatar.
- In the `ios` theme, a slotted `ion-icon` now has `4px` of space between it and the label instead of `8px`, in accordance with the iOS guidelines for buttons with an icon and a label. To revert to the previous appearance, set `IonChip.icon.leading.margin.end` and `IonChip.icon.trailing.margin.start` to `8px` for global styles, or `--ion-chip-icon-leading-margin-end` and `--ion-chip-icon-trailing-margin-start` for component-specific styles.
- In the `ios` theme, a chip with a `color` now has a background of `15%` of the color instead of `8%`, in accordance with the iOS guidelines for bezeled buttons. Its hover and focus backgrounds are now `19%` instead of `12%`, and its pressed background `23%` instead of `16%`. To revert to the previous appearance, set `IonChip.hue.bold.solid.semantic.default.background`, `IonChip.hue.bold.solid.semantic.hover.background`, `IonChip.hue.bold.solid.semantic.focus.background` and `IonChip.hue.bold.solid.semantic.activated.background` for global styles, or the matching `--ion-chip-hue-bold-solid-semantic-*-background` variables for component-specific styles.
- In the `ios` theme, a disabled chip now has an opacity of `0.5` instead of `0.4`, to match the disabled `ios` button. To revert to the previous appearance, set `IonChip.state.disabled.opacity` to `0.4` for global styles, or `--ion-chip-state-disabled-opacity` for component-specific styles.

<h4 id="version-10x-col">Col</h4>

The following breaking changes apply to `ion-col`:

1. `--ion-grid-column-padding-*` CSS variables have been replaced with per-side, per-breakpoint tokens in the `col` namespace. <sup>[1](#version-10x-col-padding-variables)</sup>
2. The breakpoint-suffixed `size`, `order` and `offset` properties have been deprecated. <sup>[2](#version-10x-col-deprecated-breakpoint-properties)</sup>
3. The `push` and `pull` properties have been deprecated. <sup>[3](#version-10x-col-deprecated-push-and-pull-properties)</sup>
4. Mode classes (`ion-col.md`, `ion-col.ios`) are no longer supported. <sup>[4](#version-10x-col-mode-classes)</sup>

<h5 id="version-10x-col-padding-variables">Padding variables</h5>

Column padding was a single value per breakpoint and is now set per-side, and the variables have moved from the `grid` namespace to the `col` namespace. Use the new token structure for global styles, or the corresponding CSS variable for component-specific overrides:

| Old (9.x) | New token (global) | New CSS variable (component-specific) |
|---|---|---|
| `--ion-grid-column-padding-{bp}` | `IonCol.breakpoint.{bp}.padding.{top\|end\|bottom\|start}` | `--ion-col-breakpoint-{bp}-padding-{top\|end\|bottom\|start}` |

<h5 id="version-10x-col-deprecated-breakpoint-properties">Deprecated breakpoint properties</h5>

The breakpoint-specific properties (`size-xs` through `size-xl`, along with the `order-*` and `offset-*` equivalents) have been deprecated in favor of setting `size`, `order`, and `offset` to an object containing screen breakpoint values. They continue to work and log a deprecation warning, but will be removed in a future major version.

The object form is the only way to target the `xxl` breakpoint.

**Version up to 9.x**

```html
<ion-col size="12" size-md="6" size-xl="3">Column</ion-col>
```

**Version 10.x+**

A breakpoint object can only be set as a JavaScript property, since an HTML attribute is always a string.

```html
<ion-col>Column</ion-col>
```

```ts
const col = document.querySelector('ion-col');
col.size = { xs: 12, md: 6, xl: 3 };
```

In a framework, bind the object directly:

```tsx
<IonCol size={{ xs: 12, md: 6, xl: 3 }}>Column</IonCol>
```

The unsuffixed single-value form is unchanged and still applies at every screen size:

```html
<ion-col size="6">Column</ion-col>
```

To reset a column to the default flex layout at a breakpoint and above, use an empty string or `null` — the equivalent of the old value-less attribute (`<ion-col size="12" size-md>`):

```ts
col.size = { xs: 12, md: null };
```

If both forms are set for the same property, the object form takes precedence, and the suffixed properties are ignored with a warning.

<h5 id="version-10x-col-deprecated-push-and-pull-properties">Deprecated <code>push</code> and <code>pull</code> properties</h5>

The `push` and `pull` properties have been disabled. They now log a deprecation warning and no longer affect layout. Use the `order` property to achieve a similar result.

**Example 1: Swap two columns**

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

**Example 2: Reorder columns with specific sizes**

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

**Example 3: Push**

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

**Example 4: Push and Pull**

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
    <ion-col size="auto" order="2">
      <div>ion-col size="auto" order="2"</div>
    </ion-col>
    <ion-col size="auto" order="1">
      <div>ion-col size="auto" order="1"</div>
    </ion-col>
  </ion-row>
</ion-grid>
```

<h5 id="version-10x-col-mode-classes">Mode classes</h5>

Remove any instances that target the mode classes: `ion-col.md`, `ion-col.ios`.

<h4 id="version-10x-content">Content</h4>

The following breaking changes apply to `ion-content`:

1. The `--background` CSS variable has been replaced, and `--color` has been removed.
2. Content inherits its text color from its parent in every theme.
3. `--padding-*` CSS variables are no longer part of the documented public API (but remain functional).
4. `--keyboard-offset`, `--offset-top`, and `--offset-bottom` have been renamed to the `--internal-*` namespace with no replacement.
5. Mode classes (`ion-content.md`, `ion-content.ios`) are no longer supported.

<h5>Removed CSS variables</h5>

`--background` and `--color` have been removed. Use the new token structure for global styles, or the corresponding CSS variable for component-specific overrides:

| Old (9.x) | New token (global) | New CSS variable (component-specific) |
|---|---|---|
| `--background` | `IonContent.background` | `--ion-content-default-background` |

`--color` has no replacement. Set `color` on `ion-content` or one of its ancestors instead.

<h5>Inherited text color</h5>

In the `ios` and `md` themes, content set its text color to `--ion-text-color`, which overrode any `color` set on an ancestor such as `ion-modal`. Content now inherits its text color in every theme, so it follows the closest ancestor that sets one.

<h5>Padding variables</h5>

New code should use the token-based API:

| Old (9.x) | New token (global) | New CSS variable (component-specific) |
|---|---|---|
| `--padding-top` | `IonContent.padding.top` | `--ion-content-padding-top` |
| `--padding-end` | `IonContent.padding.end` | `--ion-content-padding-end` |
| `--padding-bottom` | `IonContent.padding.bottom` | `--ion-content-padding-bottom` |
| `--padding-start` | `IonContent.padding.start` | `--ion-content-padding-start` |

> [!NOTE]
> The `--padding-*` overrides and `.ion-padding`, `.ion-padding-*` utility classes in `css/padding.scss` continue to work — `ion-content` honors them as a fallback when the new token is unset. They are no longer part of the documented public API (only `--ion-content-padding-*` is listed in `core/api.txt`), but existing usage will not break.

<h5>Internal-only variables</h5>

The following CSS variables were previously documented `@prop`s on `ion-content` and have been renamed to the `--internal-*` namespace, removing them from the public API:

| Old (9.x) | New |
|---|---|
| `--keyboard-offset` | `--internal-keyboard-offset` |
| `--offset-top` | `--internal-offset-top` |
| `--offset-bottom` | `--internal-offset-bottom` |

These are managed by `ion-content` itself (keyboard avoidance and header/footer offsets) and were never intended for consumer override. There is no replacement — any code that was setting them directly should be removed.

<h5>Mode classes</h5>

Remove any instances that target the mode classes: `ion-content.md`, `ion-content.ios`.

<h4 id="version-10x-datetime">Datetime</h4>

- The `ion-buttons` component has been removed from the internal implementation of `ion-datetime` and is no longer required when passing custom buttons to the `slot="buttons"`. When providing custom buttons, use a `div` element instead of `ion-buttons`. While existing code using `ion-buttons` may continue to work visually, future updates to the `ion-buttons` component may cause any styles you rely on to break.

<h4 id="version-10x-grid">Grid</h4>

The following breaking changes apply to `ion-grid`:

1. `--ion-grid-padding-*` CSS variables have been replaced with per-side, per-breakpoint tokens. <sup>[1](#version-10x-grid-padding-variables)</sup>
2. `--ion-grid-width-*` CSS variables for the fixed grid have been replaced with per-breakpoint tokens. <sup>[2](#version-10x-grid-fixed-width-variables)</sup>
3. Mode classes (`ion-grid.md`, `ion-grid.ios`) are no longer supported. <sup>[3](#version-10x-grid-mode-classes)</sup>

<h5 id="version-10x-grid-padding-variables">Padding variables</h5>

Grid padding was a single value per breakpoint and is now set per-side. Use the new token structure for global styles, or the corresponding CSS variable for component-specific overrides:

| Old (9.x) | New token (global) | New CSS variable (component-specific) |
|---|---|---|
| `--ion-grid-padding-{bp}` | `IonGrid.breakpoint.{bp}.padding.{top\|end\|bottom\|start}` | `--ion-grid-breakpoint-{bp}-padding-{top\|end\|bottom\|start}` |

<h5 id="version-10x-grid-fixed-width-variables">Fixed width variables</h5>

| Old (9.x) | New token (global) | New CSS variable (component-specific) |
|---|---|---|
| `--ion-grid-width-{bp}` | `IonGrid.breakpoint.{bp}.width` | `--ion-grid-breakpoint-{bp}-width` |

<h5 id="version-10x-grid-mode-classes">Mode classes</h5>

Remove any instances that target the mode classes: `ion-grid.md`, `ion-grid.ios`.

<h4 id="version-10x-image">Image</h4>

The following breaking changes apply to `ion-img`:

1. Mode classes (`ion-img.md`, `ion-img.ios`) are no longer supported.

<h5>Mode classes</h5>

Remove any instances that target the mode classes: `ion-img.md`, `ion-img.ios`.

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

Calling `focus()` on the `ion-input` element now focuses the native input and passes along focus options such as `preventScroll`.

When a label is passed to the `label` slot, `ion-input` no longer assigns an `id` to the slotted element or references it with `aria-labelledby`. The text of the slotted label is set as the `aria-label` of the native input instead. Hidden content is left out, and an `aria-label` on the slotted label or an element inside it is used in place of that element's text.

Firefox's password manager does not fully support inputs inside a shadow root (see [Firefox bug 1629226](https://bugzilla.mozilla.org/show_bug.cgi?id=1629226)). A saved login is only offered in an `ion-input` with `type="password"`, not in the username field, and only the password is filled. Credentials entered in `ion-input` are not offered to be saved. Chrome and Safari are not affected.

<h4 id="version-10x-input-otp">Input Otp</h4>

Converted `ion-input-otp` to use [Shadow DOM](https://developer.mozilla.org/en-US/docs/Web/Web_Components/Using_shadow_DOM).

If you were targeting the internals of `ion-input-otp` in your CSS, you will need to target the `group`, `container`, `native`, `separator` or `description` [Shadow Parts](https://ionicframework.com/docs/theming/css-shadow-parts) instead, or use the provided CSS Variables.

<h4 id="version-10x-item">Item</h4>

The lines between items are drawn with an element instead of a border, so `--border-width` and `--inner-border-width` no longer show, hide or resize them, and `--border-style` no longer changes their style. `--border-color` still sets their color.

`--border-width` and `--inner-border-width` still draw a border on the item, so an app that set them to thicken a line now gets that border on top of the line. Remove those overrides. To hide a line, set `lines="none"` on the item or the list. To show one, set `lines="full"` or `lines="inset"`.

<h4 id="version-10x-item-divider">Item Divider</h4>

- Component CSS variables have been removed. The component now utilizes the centralized Ionic Theming system. Global updates should be managed via the theme tokens file, while component-specific overrides are handled through localized CSS variables.
   - `--background` is replaced by `IonItemDivider.background` for global styles and `--ion-item-divider-background` for component-specific overrides.
   - `--color` is replaced by `IonItemDivider.color` for global styles and `--ion-item-divider-color` for component-specific overrides.
   - `--padding-top` is replaced by `IonItemDivider.padding.top` for global styles and `--ion-item-divider-padding-top` for component-specific overrides.
   - `--padding-end` is replaced by `IonItemDivider.padding.end` for global styles and `--ion-item-divider-padding-end` for component-specific overrides.
   - `--padding-bottom` is replaced by `IonItemDivider.padding.bottom` for global styles and `--ion-item-divider-padding-bottom` for component-specific overrides.
   - `--padding-start` is replaced by `IonItemDivider.padding.start` for global styles and `--ion-item-divider-padding-start` for component-specific overrides.
   - `--inner-padding-top` is replaced by `IonItemDivider.inner.padding.top` for global styles and `--ion-item-divider-inner-padding-top` for component-specific overrides.
   - `--inner-padding-end` is replaced by `IonItemDivider.inner.padding.end` for global styles and `--ion-item-divider-inner-padding-end` for component-specific overrides.
   - `--inner-padding-bottom` is replaced by `IonItemDivider.inner.padding.bottom` for global styles and `--ion-item-divider-inner-padding-bottom` for component-specific overrides.
   - `--inner-padding-start` is replaced by `IonItemDivider.inner.padding.start` for global styles and `--ion-item-divider-inner-padding-start` for component-specific overrides.
- Specific mode classes (e.g., `ion-item-divider.md`) are no longer supported. Style modifications based on the active theme must be implemented using theme tokens rather than direct class targeting.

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

<h4 id="version-10x-menu-toggle">Menu Toggle</h4>

The following breaking changes apply to `ion-menu-toggle`:

1. Mode classes (`ion-menu-toggle.md`, `ion-menu-toggle.ios`) are no longer supported.

<h5>Mode classes</h5>

Remove any instances that target the mode classes: `ion-menu-toggle.md`, `ion-menu-toggle.ios`.

<h4 id="version-10x-nav-link">Nav Link</h4>

Converted `ion-nav-link` to use [Shadow DOM](https://developer.mozilla.org/en-US/docs/Web/Web_Components/Using_shadow_DOM).

`ion-nav-link` does not render any internal elements, so there are no Shadow Parts to target. Content placed inside of `ion-nav-link` is rendered through a default slot and stays in the light DOM, so existing markup, click behavior and styles targeting that content do not need to change.

<h4 id="version-10x-note">Note</h4>

The following breaking changes apply to `ion-note`:

1. `--color` has been replaced. <sup>[1](#version-10x-note-replaced-css-variables)</sup>
2. The color applied by the `color` prop is now driven by the centralized Ionic Theming system, scoped to the new `hue` property. <sup>[2](#version-10x-note-hue)</sup>
3. Mode classes (`ion-note.md`, `ion-note.ios`) are no longer supported. <sup>[3](#version-10x-note-mode-classes)</sup>
4. The `ios` note is larger and has a set line height and letter spacing. <sup>[4](#version-10x-note-ios-typography)</sup>
5. The `md` note is smaller and has a set line height and letter spacing. <sup>[5](#version-10x-note-md-typography)</sup>

<h5 id="version-10x-note-replaced-css-variables">Replaced CSS variables</h5>

Use the new token structure for global styles, or the corresponding CSS variable for component-specific overrides:

| Old (9.x) | New token (global) | New CSS variable (component-specific) |
|---|---|---|
| `--color` | `IonNote.hue.bold.default.color` | `--ion-note-hue-bold-default-color` |

> [!NOTE]
> A note with `hue="subtle"` reads `IonNote.hue.subtle.default.color` for global styles, or `--ion-note-hue-subtle-default-color` for component-specific styles.

<h5 id="version-10x-note-hue">New <code>hue</code> property and color tokens</h5>

A new `hue` property selects between vibrant and muted color variants. It defaults to `"bold"`.

When `color` is set, a bold note now uses the color's `foreground` variant instead of `base`, which is darker so the text stays readable on the page. To revert to the previous appearance, set `IonNote.hue.bold.semantic.default.color` to `var(--ion-color-base)` for global styles, or `--ion-note-hue-bold-semantic-default-color` for component-specific styles.

When `color` is set, the note color now reads from a token instead of `--ion-color-base` directly. Global overrides should use the theme tokens; component-specific overrides use the corresponding CSS variables:

| Hue | Token (global) | CSS variable (component-specific) |
|---|---|---|
| `bold` | `IonNote.hue.bold.semantic.default.color` | `--ion-note-hue-bold-semantic-default-color` |
| `subtle` | `IonNote.hue.subtle.semantic.default.color` | `--ion-note-hue-subtle-semantic-default-color` |

<h5 id="version-10x-note-mode-classes">Mode classes</h5>

Remove any instances that target the mode classes: `ion-note.md`, `ion-note.ios`.

<h5 id="version-10x-note-ios-typography">iOS typography</h5>

In the `ios` theme, the note now matches the detail text of an iOS list row, in accordance with the iOS guidelines:

- The font size is now `17px` instead of `16px`. To revert to the previous appearance, set `IonNote.font.size` to `max(14px, 1rem)` for global styles, or `--ion-note-font-size` for component-specific styles.
- The line height is now `1.294` (`22px` at `17px`) instead of inherited. To revert to the previous appearance, set `IonNote.line.height` to `inherit` for global styles, or `--ion-note-line-height` for component-specific styles.
- The letter spacing is now `-0.0235em` (`-0.4px` at `17px`) instead of inherited. To revert to the previous appearance, set `IonNote.letterSpacing` to `inherit` for global styles, or `--ion-note-letter-spacing` for component-specific styles.

<h5 id="version-10x-note-md-typography">Material Design typography</h5>

In the `md` theme, the note now uses the caption style of a Material Design list's metadata, in accordance with the Material Design guidelines:

- The font size is now `12px` instead of `14px`. To revert to the previous appearance, set `IonNote.font.size` for global styles, or `--ion-note-font-size` for component-specific styles.
- In items and item dividers, the font size is now `12px` instead of `11px`, the same as anywhere else. To revert to the previous appearance, set `--ion-note-font-size` on those notes, such as `ion-item ion-note`.
- The line height is now `1rem` (`16px`) instead of inherited. To revert to the previous appearance, set `IonNote.line.height` to `inherit` for global styles, or `--ion-note-line-height` for component-specific styles.
- The letter spacing is now `0.0333em` (`0.4px` at `12px`) instead of inherited. To revert to the previous appearance, set `IonNote.letterSpacing` to `inherit` for global styles, or `--ion-note-letter-spacing` for component-specific styles.
- In items and item dividers, the note no longer has `10px` of space below it.

<h4 id="version-10x-radio-group">Radio Group</h4>

Converted `ion-radio-group` to use [Shadow DOM](https://developer.mozilla.org/en-US/docs/Web/Web_Components/Using_shadow_DOM).

If you were targeting the internals of `ion-radio-group` in your CSS, you will need to target the `supporting-text`, `helper-text` or `error-text` [Shadow Parts](https://ionicframework.com/docs/theming/css-shadow-parts) instead, or use the provided CSS Variables.

Additionally, the `radio-group-wrapper` div element has been removed, causing slotted elements to be direct children of the `ion-radio-group`.

<h4 id="version-10x-refresher">Refresher</h4>

- The deprecated `ionStart` event has been removed. Use the `ionPullStart` event instead, which is emitted at the same point in the pull gesture.

<h4 id="version-10x-ripple-effect">Ripple Effect</h4>

The following breaking changes apply to `ion-ripple-effect`:

1. The previously undocumented `--ripple-opacity` CSS variable has been renamed to `--ion-ripple-effect-opacity`. <sup>[1](#version-10x-ripple-effect-opacity-variable)</sup>
2. Mode classes (`ion-ripple-effect.md`, `ion-ripple-effect.ios`) are no longer supported. <sup>[2](#version-10x-ripple-effect-mode-classes)</sup>

<h5 id="version-10x-ripple-effect-opacity-variable">Opacity variable</h5>

The ripple fade opacity is now part of the centralized Ionic Theming system. Use the new token structure for global styles, or the corresponding CSS variable for component-specific overrides:

| Old (9.x) | New token (global) | New CSS variable (component-specific) |
|---|---|---|
| `--ripple-opacity` | `IonRippleEffect.opacity` | `--ion-ripple-effect-opacity` |

<h5 id="version-10x-ripple-effect-mode-classes">Mode classes</h5>

Remove any instances that target the mode classes: `ion-ripple-effect.md`, `ion-ripple-effect.ios`.

<h4 id="version-10x-route">Route</h4>

Converted `ion-route` to use [Shadow DOM](https://developer.mozilla.org/en-US/docs/Web/Web_Components/Using_shadow_DOM).

`ion-route` does not render any internal elements, so there are no Shadow Parts to target. Nested `ion-route` elements are still read by `ion-router` from the light DOM, so route definitions do not need to change. Any other content placed inside of `ion-route` is no longer part of the rendered tree.

<h4 id="version-10x-route-redirect">Route Redirect</h4>

Converted `ion-route-redirect` to use [Shadow DOM](https://developer.mozilla.org/en-US/docs/Web/Web_Components/Using_shadow_DOM).

`ion-route-redirect` does not render any internal elements, so there are no Shadow Parts to target. Redirect definitions do not need to change. Any content placed inside of `ion-route-redirect` is no longer part of the rendered tree.

<h4 id="version-10x-router-link">Router Link</h4>

The following breaking changes apply to `ion-router-link`:

1. `--color` has been replaced. <sup>[1](#version-10x-router-link-replaced-css-variables)</sup>
2. `--background` has been removed. <sup>[2](#version-10x-router-link-removed-css-variables)</sup>
3. The color applied by the `color` prop is now driven by the centralized Ionic Theming system, scoped to the new `hue` property. <sup>[3](#version-10x-router-link-hue)</sup>
4. The text color now uses the color's `foreground` variant instead of `base`. <sup>[4](#version-10x-router-link-foreground)</sup>
5. In the `md` and `ios` themes, a focused router link now shows a tinted background instead of the browser's focus ring. In the `ionic` theme, it shows a 2px ring. <sup>[5](#version-10x-router-link-focus)</sup>
6. Mode classes (`ion-router-link.md`, `ion-router-link.ios`) are no longer supported. <sup>[6](#version-10x-router-link-mode-classes)</sup>

<h5 id="version-10x-router-link-replaced-css-variables">Replaced CSS variables</h5>

Use the new token structure for global styles, or the corresponding CSS variable for component-specific overrides:

| Old (9.x) | New token (global) | New CSS variable (component-specific) |
|---|---|---|
| `--color` | `IonRouterLink.hue.bold.default.color` | `--ion-router-link-hue-bold-default-color` |

> [!NOTE]
> `--color` only applied when `color` was not set. A router link with `hue="subtle"` reads `--ion-router-link-hue-subtle-default-color` instead.

<h5 id="version-10x-router-link-removed-css-variables">Removed CSS variables</h5>

`--background` has been removed, since a router link has no background of its own. To give a link a background, set `background` on `ion-router-link` directly.

<h5 id="version-10x-router-link-hue">New <code>hue</code> property and color tokens</h5>

A new `hue` property selects between vibrant and muted color variants. It defaults to `"bold"`.

When `color` is set, the text color now reads from a token instead of `--ion-color-base` directly:

| Hue | Token (global) | CSS variable (component-specific) |
|---|---|---|
| `bold` | `IonRouterLink.hue.bold.semantic.default.color` | `--ion-router-link-hue-bold-semantic-default-color` |
| `subtle` | `IonRouterLink.hue.subtle.semantic.default.color` | `--ion-router-link-hue-subtle-semantic-default-color` |

<h5 id="version-10x-router-link-foreground">Text color</h5>

A bold router link now uses the `foreground` variant of its color instead of `base`, in every theme. In the light palette, `foreground` is a darker shade of the color, so the text stays readable on the page. This applies to the default link, which uses `primary`, and to a link with `color` set. To revert to the previous appearance, set the tokens for global styles or the CSS variables for component-specific styles:

| Link | Token (global) | Value | CSS variable (component-specific) |
|---|---|---|---|
| Default | `IonRouterLink.hue.bold.default.color` | `var(--ion-color-primary)` | `--ion-router-link-hue-bold-default-color` |
| `color` set | `IonRouterLink.hue.bold.semantic.default.color` | `var(--ion-color-base)` | `--ion-router-link-hue-bold-semantic-default-color` |

<h5 id="version-10x-router-link-focus">Focus style</h5>

When a router link is focused with the keyboard in the `md` and `ios` themes, it now shows a background tinted with its color instead of the browser's default focus ring, the same as a clear button: 12% opacity in `md` and 10% in `ios`. The background reaches 2px above and below the text and 4px to each side, without moving it. In the `ionic` theme, it shows a 2px ring with no background. Customize it with the tokens for global styles, or the CSS variables for component-specific styles:

| Property | Token (global) | CSS variable (component-specific) |
|---|---|---|
| Background | `IonRouterLink.hue.bold.focus.background` | `--ion-router-link-hue-bold-focus-background` |
| Background, `color` set | `IonRouterLink.hue.bold.semantic.focus.background` | `--ion-router-link-hue-bold-semantic-focus-background` |
| Corner radius | `IonRouterLink.state.focus.border.radius` | `--ion-router-link-state-focus-border-radius` |
| Padding | `IonRouterLink.state.focus.padding` | `--ion-router-link-state-focus-padding-top`, `-end`, `-bottom`, `-start` |

> [!NOTE]
> A router link with `hue="subtle"` reads the `subtle` tokens instead. To show a ring, set `IonRouterLink.state.focus.ring.color`, `.style` and `.width`.

<h5 id="version-10x-router-link-mode-classes">Mode classes</h5>

Remove any instances that target the mode classes: `ion-router-link.md`, `ion-router-link.ios`.

<h4 id="version-10x-row">Row</h4>

The following breaking changes apply to `ion-row`:

1. Mode classes (`ion-row.md`, `ion-row.ios`) are no longer supported. <sup>[1](#version-10x-row-mode-classes)</sup>

<h5 id="version-10x-row-mode-classes">Mode classes</h5>

Remove any instances that target the mode classes: `ion-row.md`, `ion-row.ios`.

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

<h4 id="version-10x-skeleton-text">Skeleton Text</h4>

The following breaking changes apply to `ion-skeleton-text`:

1. `--background` and `--background-rgb` CSS variables have been replaced with per-state background tokens, each split into an RGB value and an alpha. <sup>[1](#version-10x-skeleton-text-replaced-css-variables)</sup>
2. `--border-radius` has been replaced. <sup>[1](#version-10x-skeleton-text-replaced-css-variables)</sup>
3. Mode classes (`ion-skeleton-text.md`, `ion-skeleton-text.ios`) are no longer supported. <sup>[2](#version-10x-skeleton-text-mode-classes)</sup>

<h5 id="version-10x-skeleton-text-replaced-css-variables">Replaced CSS variables</h5>

The background is now defined per state (resting and animated), and each state exposes an RGB value plus an alpha so the color and its opacity can be set independently. Use the new token structure for global styles, or the corresponding CSS variable for component-specific overrides:

| Old (9.x) | New token (global) | New CSS variable (component-specific) |
|---|---|---|
| `--background-rgb` | `IonSkeletonText.default.background.rgb` | `--ion-skeleton-text-default-background-rgb` |
| `--background-rgb` | `IonSkeletonText.animated.background.rgb` | `--ion-skeleton-text-animated-background-rgb` |
| `--border-radius` | `IonSkeletonText.border.radius` | `--ion-skeleton-text-border-radius` |

The previously fixed opacities are now adjustable through new per-state alpha tokens (`IonSkeletonText.default.background.alpha` / `--ion-skeleton-text-default-background-alpha`, and the `animated` equivalents).

> [!NOTE]
> `--background` (the resting color) has been removed with no one-to-one replacement; set `--ion-skeleton-text-default-background-rgb` (and optionally `--ion-skeleton-text-default-background-alpha`) instead. The single `--background-rgb` variable previously tinted both the resting fill and the animated shimmer. It is now split per state, so set both `--ion-skeleton-text-default-background-rgb` and `--ion-skeleton-text-animated-background-rgb` to recolor both.

<h5 id="version-10x-skeleton-text-mode-classes">Mode classes</h5>

Remove any instances that target the mode classes: `ion-skeleton-text.md`, `ion-skeleton-text.ios`.

<h4 id="version-10x-spinner">Spinner</h4>

- Component CSS variables have been removed. The component now utilizes the centralized Ionic Theming system. Global updates should be managed via the theme tokens file, while component-specific overrides are handled through localized CSS variables.
   - `--color` is replaced by `IonSpinner.color` for global styles and
`--ion-spinner-color` for component-specific styles.
- CSS classes now include the property name to improve clarity.
  - `.spinner-[spinner-name]` → `.spinner-name-[spinner-name]`
- Specific mode classes (e.g., `ion-spinner.md`) are no longer supported. Style modifications based on the active theme must be implemented using theme tokens rather than direct class targeting.

<h4 id="version-10x-split-pane">Split Pane</h4>

- The default value of the `when` property changed from `'(min-width: 992px)'` to the equivalent `'lg'` shortcut. The default behavior is unchanged, but the shortcut now resolves through the global `screenBreakpoints` config, so overriding `lg` also changes when the split pane becomes visible. Code that compares `when` against the literal `'(min-width: 992px)'` should be updated.

<h4 id="version-10x-text">Text</h4>

The following breaking changes apply to `ion-text`:

1. The color applied by the `color` prop is now driven by the centralized Ionic Theming system, scoped to the new `hue` property.
2. Mode classes (`ion-text.md`, `ion-text.ios`) are no longer supported.

<h5>New `hue` property and color tokens</h5>

A new `hue` property selects between vibrant and muted color variants. It defaults to `"bold"`, which preserves prior behavior when `color` is set.

When `color` is set, the text color now reads from a token instead of `--ion-color-base` directly. Global overrides should use the theme tokens; component-specific overrides use the corresponding CSS variables:

| Hue | Token (global) | CSS variable (component-specific) |
|---|---|---|
| `bold` | `IonText.hue.bold.semantic.default.color` | `--ion-text-hue-bold-semantic-default-color` |
| `subtle` | `IonText.hue.subtle.semantic.default.color` | `--ion-text-hue-subtle-semantic-default-color` |

<h5>Mode classes</h5>

Remove any instances that target the mode classes: `ion-text.md`, `ion-text.ios`.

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

<h4 id="version-10x-thumbnail">Thumbnail</h4>

The following breaking changes apply to `ion-thumbnail`:

1. `--size` has been split into separate `--ion-thumbnail-width` and `--ion-thumbnail-height` CSS variables. <sup>[1](#version-10x-thumbnail-replaced-css-variables)</sup>
2. `--border-radius` has been replaced. <sup>[1](#version-10x-thumbnail-replaced-css-variables)</sup>
3. Mode classes (`ion-thumbnail.md`, `ion-thumbnail.ios`) are no longer supported. <sup>[2](#version-10x-thumbnail-mode-classes)</sup>

<h5 id="version-10x-thumbnail-replaced-css-variables">Replaced CSS variables</h5>

`--size` and `--border-radius` have been replaced. Use the new token structure for global styles, or the corresponding CSS variable for component-specific overrides:

| Old (9.x) | New token (global) | New CSS variable (component-specific) |
|---|---|---|
| `--size` | `IonThumbnail.width` | `--ion-thumbnail-width` |
| `--size` | `IonThumbnail.height` | `--ion-thumbnail-height` |
| `--border-radius` | `IonThumbnail.border.radius` | `--ion-thumbnail-border-radius` |

> [!NOTE]
> Code that previously set `--size: 48px` on `ion-thumbnail` must now set both `--ion-thumbnail-width: 48px` and `--ion-thumbnail-height: 48px`.

<h5 id="version-10x-thumbnail-slotted">Slotted inside `ion-item` or `ion-item-divider`</h5>

When `ion-thumbnail` is slotted inside a parent component, the parent owns the sizing.

Use the **parent's** thumbnail tokens instead:

| Context | New token (global) | New CSS variable (component-specific) |
|---|---|---|
| Inside `ion-item` | `IonItem.thumbnail.width` / `IonItem.thumbnail.height` | `--ion-item-thumbnail-width` / `--ion-item-thumbnail-height` |
| Inside `ion-item-divider` | `IonItemDivider.thumbnail.width` / `IonItemDivider.thumbnail.height` | `--ion-item-divider-thumbnail-width` / `--ion-item-divider-thumbnail-height` |

<h5 id="version-10x-thumbnail-mode-classes">Mode classes</h5>

Remove any instances that target the mode classes: `ion-thumbnail.md`, `ion-thumbnail.ios`.

<h4 id="version-10x-title">Title</h4>

The following breaking changes apply to `ion-title`:

1. `--color` has been replaced. <sup>[1](#version-10x-title-replaced-css-variables)</sup>
2. The color applied by the `color` prop is now driven by the centralized Ionic Theming system, scoped to the new `hue` property. <sup>[2](#version-10x-title-hue)</sup>
3. The size classes now include the property name, and a title without `size` is now `medium`. <sup>[3](#version-10x-title-size-classes)</sup>
4. The `title-rtl` class has been removed. <sup>[4](#version-10x-title-rtl-class)</sup>
5. Mode classes (`ion-title.md`, `ion-title.ios`) are no longer supported. <sup>[5](#version-10x-title-mode-classes)</sup>
6. In the `md` theme, a tap on the title's padding no longer counts as a tap on the title. <sup>[6](#version-10x-title-padding-taps)</sup>
7. The `ios` small title has more padding at its sides, and the `md` title has tighter letter spacing. <sup>[7](#version-10x-title-spacing)</sup>

<h5 id="version-10x-title-replaced-css-variables">Replaced CSS variables</h5>

Use the new token structure for global styles, or the corresponding CSS variable for component-specific overrides:

| Old (9.x) | New token (global) | New CSS variable (component-specific) |
|---|---|---|
| `--color` | `IonTitle.color` | `--ion-title-color` |

<h5 id="version-10x-title-hue">New <code>hue</code> property and color tokens</h5>

A new `hue` property selects between vibrant and muted color variants. It defaults to `"bold"`.

When `color` is set, a bold title now uses the color's `foreground` variant instead of `base`, which is darker so the text stays readable on the page. To revert to the previous appearance, set `IonTitle.hue.bold.semantic.default.color` to `var(--ion-color-base)` for global styles, or `--ion-title-hue-bold-semantic-default-color` for component-specific styles.

When `color` is set, the title color now reads from a token instead of `--ion-color-base` directly. Global overrides should use the theme tokens; component-specific overrides use the corresponding CSS variables:

| Hue | Token (global) | CSS variable (component-specific) |
|---|---|---|
| `bold` | `IonTitle.hue.bold.semantic.default.color` | `--ion-title-hue-bold-semantic-default-color` |
| `subtle` | `IonTitle.hue.subtle.semantic.default.color` | `--ion-title-hue-subtle-semantic-default-color` |

<h5 id="version-10x-title-size-classes">Size classes</h5>

The classes `ion-title` adds for its size now include the property name. A title without `size` is now `medium`, which can also be set explicitly:

| Old (9.x) | New |
|---|---|
| `title-default` | `title-size-medium` |
| `title-small` | `title-size-small` |
| `title-large` | `title-size-large` |

`ion-toolbar` builds its own classes from these, so they change as well. Refer to [Toolbar](#version-10x-toolbar-title-size-classes).

<h5 id="version-10x-title-rtl-class"><code>title-rtl</code> class</h5>

`ion-title` no longer adds the `title-rtl` class. Use the `:dir(rtl)` pseudo-class instead:

```diff
-ion-title.title-rtl { }
+ion-title:dir(rtl) { }
```

<h5 id="version-10x-title-mode-classes">Mode classes</h5>

Remove any instances that target the mode classes: `ion-title.md`, `ion-title.ios`.

<h5 id="version-10x-title-padding-taps">Taps on the title's padding</h5>

In the `md` theme, a tap on the padding at the start or end of `ion-title` now reaches the element behind it, usually `ion-toolbar`, instead of the title. This matches the `ios` and `ionic` themes. Taps on the text, and on the rest of the title, still reach `ion-title`.

If an app listens for taps on `ion-title` and needs them to include the padding, listen on `ion-toolbar` instead.

<h5 id="version-10x-title-spacing">Spacing</h5>

- The `ios` small title's start and end padding is now `16px` instead of `9px`, in accordance with the iOS guidelines. To revert to the previous appearance, set `IonTitle.size.small.padding.start` and `IonTitle.size.small.padding.end` to `9px` for global styles, or `--ion-title-size-small-padding-start` and `--ion-title-size-small-padding-end` for component-specific styles.
- The `md` title's letter spacing is now `0.0075em` instead of `0.0125em`, in accordance with the Material Design 2 guidelines. To revert to the previous appearance, set `IonTitle.letter.spacing` to `0.0125em` for global styles, or `--ion-title-letter-spacing` for component-specific styles.

<h4 id="version-10x-toolbar">Toolbar</h4>

The following breaking changes apply to `ion-toolbar`:

1. The classes it adds for a slotted title's size now include the property name. <sup>[1](#version-10x-toolbar-title-size-classes)</sup>

<h5 id="version-10x-toolbar-title-size-classes">Title size classes</h5>

The classes `ion-toolbar` adds for a slotted title's size now include the property name, following the title's own size classes. Refer to [Title](#version-10x-title-size-classes).

| Old (9.x) | New |
|---|---|
| `toolbar-title-default` | `toolbar-title-size-medium` |
| `toolbar-title-small` | `toolbar-title-size-small` |
| `toolbar-title-large` | `toolbar-title-size-large` |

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
