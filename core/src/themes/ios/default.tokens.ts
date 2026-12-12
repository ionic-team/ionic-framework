import {
  rgba,
  currentColor,
  clamp,
  mix,
  dynamicFont,
  dynamicFontMax,
  dynamicFontClamp,
  dynamicFontMin,
  ionColor,
  overlay,
} from '../../utils/theme';
import { defaultTheme as baseDefaultTheme } from '../base/default.tokens';
import { colors as baseColors } from '../base/shared.tokens';
import type { DefaultTheme } from '../themes.interfaces';

import { darkTheme } from './dark.tokens';
import { highContrastDarkTheme } from './high-contrast-dark.tokens';
import { highContrastTheme } from './high-contrast.tokens';
import { lightTheme } from './light.tokens';
import { global, components } from './shared.tokens';

export const defaultTheme: DefaultTheme = {
  ...baseDefaultTheme,

  name: 'ios',

  palette: {
    light: lightTheme,
    dark: darkTheme,
    highContrast: highContrastTheme,
    highContrastDark: highContrastDarkTheme,
  },

  config: {
    components: {
      IonAvatar: {
        shape: 'round',
        size: 'medium',
      },

      IonBadge: {
        hue: 'bold',
        shape: 'round',
        size: 'small',
      },

      IonButton: {
        fill: 'solid',
        hue: 'bold',
        shape: 'soft',
        size: 'medium',
      },

      IonChip: {
        fill: 'solid',
        hue: 'bold',
        shape: 'round',
        size: 'large',
      },

      IonDivider: {
        spacing: 'medium',
      },

      IonNote: {
        hue: 'bold',
      },

      IonProgressBar: {
        shape: 'round',
      },

      IonRouterLink: {
        hue: 'bold',
      },

      IonSpinner: {
        size: 'medium',
      },

      IonText: {
        hue: 'bold',
      },

      IonTitle: {
        hue: 'bold',
        size: 'medium',
      },
    },
  },

  fontFamily: '-apple-system, BlinkMacSystemFont, "Helvetica Neue", "Roboto", sans-serif',

  spacing: {
    xxxxs: 'var(--ion-spacing-25)',
    xxxs: 'var(--ion-spacing-50)',
    xxs: 'var(--ion-spacing-100)',
    xs: 'var(--ion-spacing-150)',
    sm: 'var(--ion-spacing-200)',
    md: 'var(--ion-spacing-300)',
    lg: 'var(--ion-spacing-400)',
    xl: 'var(--ion-spacing-500)',
    xxl: 'var(--ion-spacing-600)',
    xxxl: 'var(--ion-spacing-700)',
    xxxxl: 'var(--ion-spacing-800)',
  },

  scaling: {
    xxxxs: 'var(--ion-scaling-200)',
    xxxs: 'var(--ion-scaling-350)',
    xxs: 'var(--ion-scaling-500)',
    xs: 'var(--ion-scaling-600)',
    sm: 'var(--ion-scaling-700)',
    md: 'var(--ion-scaling-800)',
    lg: 'var(--ion-scaling-900)',
    xl: 'var(--ion-scaling-1000)',
    xxl: 'var(--ion-scaling-1100)',
    xxxl: 'var(--ion-scaling-1200)',
    xxxxl: 'var(--ion-scaling-1600)',
  },

  borderWidth: {
    xxxxs: 'var(--ion-border-width-0)',
    xxxs: 'var(--ion-border-width-hairline)',
    xxs: 'var(--ion-border-width-25)',
    xs: 'var(--ion-border-width-50)',
    sm: 'var(--ion-border-width-75)',
    md: 'var(--ion-border-width-100)',
    lg: 'var(--ion-border-width-150)',
    xl: 'var(--ion-border-width-200)',
    xxl: 'var(--ion-border-width-250)',
    xxxl: 'var(--ion-border-width-300)',
    xxxxl: 'var(--ion-border-width-350)',
  },

  radii: {
    xxxxs: 'var(--ion-radii-0)',
    xxxs: 'var(--ion-radii-50)',
    xxs: 'var(--ion-radii-100)',
    xs: 'var(--ion-radii-150)',
    sm: 'var(--ion-radii-200)',
    md: 'var(--ion-radii-250)',
    lg: 'var(--ion-radii-300)',
    xl: 'var(--ion-radii-350)',
    xxl: 'var(--ion-radii-400)',
    xxxl: 'var(--ion-radii-500)',
    xxxxl: 'var(--ion-radii-full)',
  },

  components: {
    IonAvatar: {
      background: ionColor('primary', 'base'),
      color: ionColor('primary', 'contrast'),

      shape: {
        rectangular: {
          border: {
            radius: 'var(--ion-radii-xxxxs)',
          },
        },

        round: {
          border: {
            radius: 'var(--ion-radii-xxxxl)',
          },
        },

        soft: {
          border: {
            radius: 'var(--ion-radii-sm)',
          },
        },
      },

      size: {
        xxsmall: {
          height: 'var(--ion-scaling-400)',

          icon: {
            font: {
              size: dynamicFont(global.root, 12),
            },
          },

          initials: {
            font: {
              size: dynamicFont(global.root, 11),
              weight: 'var(--ion-font-weight-medium)',
            },

            letterSpacing: '0.006em',

            line: {
              height: 1.181818,
            },
          },

          width: 'var(--ion-scaling-400)',
        },

        xsmall: {
          height: 'var(--ion-scaling-xs)',

          icon: {
            font: {
              size: dynamicFont(global.root, 16),
            },
          },

          initials: {
            font: {
              size: dynamicFont(global.root, 12),
              weight: 'var(--ion-font-weight-medium)',
            },

            letterSpacing: '0',

            line: {
              height: 1.333333,
            },
          },

          width: 'var(--ion-scaling-xs)',
        },

        small: {
          height: 'var(--ion-scaling-750)',

          icon: {
            font: {
              size: dynamicFont(global.root, 19),
            },
          },

          initials: {
            font: {
              size: dynamicFont(global.root, 15),
              weight: 'var(--ion-font-weight-medium)',
            },

            letterSpacing: '-0.016em',

            line: {
              height: 1.333333,
            },
          },

          width: 'var(--ion-scaling-750)',
        },

        medium: {
          height: 'var(--ion-scaling-lg)',

          icon: {
            font: {
              size: dynamicFont(global.root, 22),
            },
          },

          initials: {
            font: {
              size: dynamicFont(global.root, 17),
              weight: 'var(--ion-font-weight-medium)',
            },

            letterSpacing: '-0.026em',

            line: {
              height: 1.294118,
            },
          },

          width: 'var(--ion-scaling-lg)',
        },

        large: {
          height: 'var(--ion-scaling-xxl)',

          icon: {
            font: {
              size: dynamicFont(global.root, 26),
            },
          },

          initials: {
            font: {
              size: dynamicFont(global.root, 20),
              weight: 'var(--ion-font-weight-medium)',
            },

            letterSpacing: '-0.023em',

            line: {
              height: 1.25,
            },
          },

          width: 'var(--ion-scaling-xxl)',
        },

        xlarge: {
          height: '52px',

          icon: {
            font: {
              size: dynamicFont(global.root, 30),
            },
          },

          initials: {
            font: {
              size: dynamicFont(global.root, 22),
              weight: 'var(--ion-font-weight-medium)',
            },

            letterSpacing: '-0.012em',

            line: {
              height: 1.272727,
            },
          },

          width: '52px',
        },
      },

      state: {
        disabled: {
          opacity: 0.38,
        },
      },
    },

    IonBackdrop: {
      background: baseColors.black,
    },

    IonBadge: {
      font: {
        family: 'var(--ion-font-family)',
      },

      // Hues
      hue: {
        bold: {
          default: {
            background: ionColor('primary', 'base'),
            color: ionColor('primary', 'contrast'),
          },

          semantic: {
            default: {
              background: currentColor('base'),
              color: currentColor('contrast'),
            },
          },
        },

        subtle: {
          default: {
            background: ionColor('primary', 'base', { subtle: true }),
            color: ionColor('primary', 'contrast', { subtle: true }),
          },

          semantic: {
            default: {
              background: currentColor('base', { subtle: true }),
              color: currentColor('contrast', { subtle: true }),
            },
          },
        },
      },

      // Shapes
      shape: {
        crisp: {
          border: {
            radius: 'var(--ion-radii-xxs)',
          },
        },

        soft: {
          border: {
            radius: 'var(--ion-radii-md)',
          },
        },

        round: {
          border: {
            radius: 'var(--ion-radii-xxxxl)',
          },
        },

        rectangular: {
          border: {
            radius: 'var(--ion-radii-xxxxs)',
          },
        },
      },

      // Sizes
      size: {
        small: {
          content: {
            min: {
              height: 'var(--ion-scaling-450)',
              width: 'var(--ion-scaling-450)',
            },

            padding: {
              top: 'var(--ion-spacing-xxxs)',
              end: 'var(--ion-spacing-xxs)',
              bottom: 'var(--ion-spacing-xxxs)',
              start: 'var(--ion-spacing-xxs)',
            },

            font: {
              size: dynamicFont(global.root, 12),
              weight: 'var(--ion-font-weight-medium)',
            },

            line: {
              height: 'var(--ion-line-height-xxs)',
            },
          },

          dot: {
            height: 'var(--ion-scaling-450)',

            min: {
              width: 'var(--ion-scaling-450)',
            },

            padding: {
              top: 'var(--ion-spacing-xxxs)',
              end: 'var(--ion-spacing-xxs)',
              bottom: 'var(--ion-spacing-xxxs)',
              start: 'var(--ion-spacing-xxs)',
            },
          },
        },

        medium: {
          content: {
            min: {
              height: 'var(--ion-scaling-xxs)',
              width: 'var(--ion-scaling-xxs)',
            },

            padding: {
              top: 'var(--ion-spacing-xxxs)',
              end: 'var(--ion-spacing-xs)',
              bottom: 'var(--ion-spacing-xxxs)',
              start: 'var(--ion-spacing-xs)',
            },

            font: {
              size: dynamicFontMin(global.root, 1, 14),
              weight: 'var(--ion-font-weight-medium)',
            },

            line: {
              height: 'var(--ion-line-height-xxs)',
            },
          },

          dot: {
            height: 'var(--ion-scaling-xxs)',

            min: {
              width: 'var(--ion-scaling-xxs)',
            },

            padding: {
              top: 'var(--ion-spacing-xxxs)',
              end: 'var(--ion-spacing-xs)',
              bottom: 'var(--ion-spacing-xxxs)',
              start: 'var(--ion-spacing-xs)',
            },
          },
        },

        large: {
          content: {
            min: {
              height: 'var(--ion-scaling-xs)',
              width: 'var(--ion-scaling-xs)',
            },

            padding: {
              top: 'var(--ion-spacing-75)',
              end: 'var(--ion-spacing-sm)',
              bottom: 'var(--ion-spacing-75)',
              start: 'var(--ion-spacing-sm)',
            },

            font: {
              size: dynamicFontMin(global.root, 1, 16),
              weight: 'var(--ion-font-weight-medium)',
            },

            line: {
              height: 'var(--ion-line-height-xxs)',
            },
          },

          dot: {
            height: 'var(--ion-scaling-xs)',

            min: {
              width: 'var(--ion-scaling-xs)',
            },

            padding: {
              top: 'var(--ion-spacing-75)',
              end: 'var(--ion-spacing-sm)',
              bottom: 'var(--ion-spacing-75)',
              start: 'var(--ion-spacing-sm)',
            },
          },
        },
      },
    },

    IonButton: {
      margin: {
        top: 'var(--ion-spacing-xxs)',
        end: 'var(--ion-spacing-xxxs)',
        bottom: 'var(--ion-spacing-xxs)',
        start: 'var(--ion-spacing-xxxs)',
      },

      transition: 'background-color, opacity 100ms linear',

      font: {
        family: 'var(--ion-font-family, inherit)',
      },

      letter: {
        spacing: '0',
      },

      // Hues
      hue: {
        bold: {
          solid: {
            strong: {
              font: {
                weight: 'var(--ion-font-weight-semi-bold)',
              },
            },

            default: {
              background: ionColor('primary', 'base'),
              color: ionColor('primary', 'contrast'),

              font: {
                weight: 'var(--ion-font-weight-normal)',
              },
            },

            focus: {
              background: ionColor('primary', 'shade'),
              color: ionColor('primary', 'contrast'),
            },

            hover: {
              background: ionColor('primary', 'tint'),
              color: ionColor('primary', 'contrast'),
            },

            activated: {
              background: ionColor('primary', 'shade'),
              color: ionColor('primary', 'contrast'),
            },

            disabled: {
              background: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.08),
              color: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.25),
            },

            // Any of the semantic colors like primary, secondary, etc.
            semantic: {
              default: {
                background: currentColor('base'),
                color: currentColor('contrast'),
              },

              focus: {
                background: currentColor('shade'),
                color: currentColor('contrast'),
              },

              hover: {
                background: currentColor('tint'),
                color: currentColor('contrast'),
              },

              activated: {
                background: currentColor('shade'),
                color: currentColor('contrast'),
              },

              disabled: {
                background: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.08),
                color: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.25),
              },
            },
          },

          outline: {
            strong: {
              font: {
                weight: 'var(--ion-font-weight-semi-bold)',
              },
            },

            default: {
              background: 'transparent',
              color: ionColor('primary', 'foreground'),

              border: {
                color: ionColor('primary', 'base'),
                style: 'solid',
                width: 'var(--ion-border-width-25)',
              },

              font: {
                weight: 'var(--ion-font-weight-normal)',
              },
            },

            focus: {
              background: ionColor('primary', 'base', { alpha: 0.1 }),
              color: ionColor('primary', 'foreground'),
            },

            // Fades the whole button instead of changing its color
            hover: {
              background: 'transparent',
              color: ionColor('primary', 'foreground'),
              opacity: '0.6',
            },

            activated: {
              background: ionColor('primary', 'base'),
              color: ionColor('primary', 'contrast'),
            },

            disabled: {
              border: {
                color: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.25),
              },

              color: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.25),
            },

            semantic: {
              default: {
                background: 'transparent',
                color: currentColor('foreground'),

                border: {
                  color: currentColor('base'),
                },
              },

              focus: {
                background: currentColor('base', { alpha: 0.1 }),
                color: currentColor('foreground'),
              },

              hover: {
                background: 'transparent',
                color: currentColor('foreground'),
              },

              activated: {
                background: currentColor('base'),
                color: currentColor('contrast'),
              },

              disabled: {
                border: {
                  color: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.25),
                },

                color: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.25),
              },
            },
          },

          clear: {
            strong: {
              font: {
                weight: 'var(--ion-font-weight-semi-bold)',
              },
            },

            default: {
              background: 'transparent',
              color: ionColor('primary', 'foreground'),

              // The clear fill uses a regular weight font
              font: {
                weight: 'normal',
              },
            },

            focus: {
              background: ionColor('primary', 'base', { alpha: 0.1 }),
              color: ionColor('primary', 'foreground'),
            },

            // Fades the whole button instead of changing its color
            hover: {
              background: 'transparent',
              color: ionColor('primary', 'foreground'),
              opacity: '0.6',
            },

            activated: {
              background: 'transparent',
              color: ionColor('primary', 'foreground'),
              opacity: '0.4',
            },

            disabled: {
              color: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.25),
            },

            semantic: {
              default: {
                background: 'transparent',
                color: currentColor('foreground'),
              },

              focus: {
                background: currentColor('base', { alpha: 0.1 }),
                color: currentColor('foreground'),
              },

              hover: {
                background: 'transparent',
                color: currentColor('foreground'),
              },

              activated: {
                background: 'transparent',
                color: currentColor('foreground'),
              },

              disabled: {
                color: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.25),
              },
            },
          },
        },

        subtle: {
          solid: {
            strong: {
              font: {
                weight: 'var(--ion-font-weight-semi-bold)',
              },
            },

            default: {
              background: ionColor('primary', 'base', { subtle: true }),
              color: ionColor('primary', 'contrast', { subtle: true }),

              font: {
                weight: 'var(--ion-font-weight-normal)',
              },
            },

            focus: {
              background: ionColor('primary', 'shade', { subtle: true }),
              color: ionColor('primary', 'contrast', { subtle: true }),
            },

            hover: {
              background: ionColor('primary', 'tint', { subtle: true }),
              color: ionColor('primary', 'contrast', { subtle: true }),
            },

            activated: {
              background: ionColor('primary', 'shade', { subtle: true }),
              color: ionColor('primary', 'contrast', { subtle: true }),
            },

            disabled: {
              background: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.08),
              color: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.25),
            },

            // Any of the semantic colors like primary, secondary, etc.
            semantic: {
              default: {
                background: currentColor('base', { subtle: true }),
                color: currentColor('contrast', { subtle: true }),
              },

              focus: {
                background: currentColor('shade', { subtle: true }),
                color: currentColor('contrast', { subtle: true }),
              },

              hover: {
                background: currentColor('tint', { subtle: true }),
                color: currentColor('contrast', { subtle: true }),
              },

              activated: {
                background: currentColor('shade', { subtle: true }),
                color: currentColor('contrast', { subtle: true }),
              },

              disabled: {
                background: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.08),
                color: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.25),
              },
            },
          },

          outline: {
            strong: {
              font: {
                weight: 'var(--ion-font-weight-semi-bold)',
              },
            },

            default: {
              background: 'transparent',
              color: ionColor('primary', 'foreground', { subtle: true }),

              border: {
                color: ionColor('primary', 'shade', { subtle: true }),
                style: 'solid',
                width: 'var(--ion-border-width-25)',
              },

              font: {
                weight: 'var(--ion-font-weight-normal)',
              },
            },

            focus: {
              background: ionColor('primary', 'base', { alpha: 0.1 }),
              color: ionColor('primary', 'foreground', { subtle: true }),
            },

            // Fades the whole button instead of changing its color
            hover: {
              background: 'transparent',
              color: ionColor('primary', 'foreground', { subtle: true }),
              opacity: '0.6',
            },

            activated: {
              background: ionColor('primary', 'base', { subtle: true }),
              color: ionColor('primary', 'contrast', { subtle: true }),
            },

            disabled: {
              border: {
                color: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.25),
              },

              color: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.25),
            },

            semantic: {
              default: {
                background: 'transparent',
                color: currentColor('foreground', { subtle: true }),

                border: {
                  color: currentColor('shade', { subtle: true }),
                },
              },

              focus: {
                background: currentColor('base', { alpha: 0.1 }),
                color: currentColor('foreground', { subtle: true }),
              },

              hover: {
                background: 'transparent',
                color: currentColor('foreground', { subtle: true }),
              },

              activated: {
                background: currentColor('base', { subtle: true }),
                color: currentColor('contrast', { subtle: true }),
              },

              disabled: {
                border: {
                  color: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.25),
                },

                color: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.25),
              },
            },
          },

          clear: {
            strong: {
              font: {
                weight: 'var(--ion-font-weight-semi-bold)',
              },
            },

            default: {
              background: 'transparent',
              color: ionColor('primary', 'foreground', { subtle: true }),

              // The clear fill uses a regular weight font
              font: {
                weight: 'normal',
              },
            },

            focus: {
              background: ionColor('primary', 'base', { alpha: 0.1 }),
              color: ionColor('primary', 'foreground', { subtle: true }),
            },

            // Fades the whole button instead of changing its color
            hover: {
              background: 'transparent',
              color: ionColor('primary', 'foreground', { subtle: true }),
              opacity: '0.6',
            },

            activated: {
              background: 'transparent',
              color: ionColor('primary', 'foreground', { subtle: true }),
              opacity: '0.4',
            },

            disabled: {
              color: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.25),
            },

            semantic: {
              default: {
                background: 'transparent',
                color: currentColor('foreground', { subtle: true }),
              },

              focus: {
                background: currentColor('base', { alpha: 0.1 }),
                color: currentColor('foreground', { subtle: true }),
              },

              hover: {
                background: 'transparent',
                color: currentColor('foreground', { subtle: true }),
              },

              activated: {
                background: 'transparent',
                color: currentColor('foreground', { subtle: true }),
              },

              disabled: {
                color: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.25),
              },
            },
          },
        },
      },

      // Sizes
      size: {
        small: {
          min: {
            height: clamp('23px', '1.8667em', '54px'),
          },

          padding: {
            top: 'var(--ion-spacing-xxs)',
            end: '0.6667em',
            bottom: 'var(--ion-spacing-xxs)',
            start: '0.6667em',
          },

          font: {
            size: dynamicFontMax(global.root, 3, 15),
          },

          icon: {
            font: {
              size: '1.2em',
            },

            leading: {
              margin: {
                top: 'var(--ion-spacing-0)',
                end: '0.2222em',
                bottom: 'var(--ion-spacing-0)',
                start: 'var(--ion-spacing-0)',
              },
            },

            trailing: {
              margin: {
                top: 'var(--ion-spacing-0)',
                end: 'var(--ion-spacing-0)',
                bottom: 'var(--ion-spacing-0)',
                start: '0.2222em',
              },
            },
          },

          iconOnly: {
            padding: {
              top: 'var(--ion-spacing-0)',
              end: 'var(--ion-spacing-0)',
              bottom: 'var(--ion-spacing-0)',
              start: 'var(--ion-spacing-0)',
            },

            icon: {
              font: {
                /**
                 * The values were provided through a native iOS app.
                 * min font size: 12px, default font size: 17px, max font size: 40px
                 * The `em` is relative to the button's font size, not the root, so it can't use `dynamicFontClamp`
                 */
                size: clamp('12.1394px', '1.1333em', '40.1856px'),
              },
            },
          },

          spinner: {
            // `medium`, the default, matches the icon; the other sizes keep their standalone ratio to it
            size: {
              xsmall: {
                height: '0.6857em',
                width: '0.6857em',
              },

              small: {
                height: '0.8571em',
                width: '0.8571em',
              },

              medium: {
                height: '1.2em',
                width: '1.2em',
              },

              large: {
                height: '1.5429em',
                width: '1.5429em',
              },

              xlarge: {
                height: '2.0571em',
                width: '2.0571em',
              },
            },
          },

          badge: {
            leading: {
              margin: {
                top: 'var(--ion-spacing-0)',
                end: 'var(--ion-spacing-xxs)',
                bottom: 'var(--ion-spacing-0)',
                start: 'var(--ion-spacing-0)',
              },
            },

            trailing: {
              margin: {
                top: 'var(--ion-spacing-0)',
                end: 'var(--ion-spacing-0)',
                bottom: 'var(--ion-spacing-0)',
                start: 'var(--ion-spacing-xxs)',
              },
            },
          },
        },

        medium: {
          min: {
            height: clamp('30px', '2em', '60px'),
          },

          padding: {
            top: '7px',
            end: '0.7059em',
            bottom: '7px',
            start: '0.7059em',
          },

          font: {
            size: dynamicFontMax(global.root, 3, 17),
          },

          icon: {
            font: {
              size: '1.2em',
            },

            leading: {
              margin: {
                top: 'var(--ion-spacing-0)',
                end: '0.1961em',
                bottom: 'var(--ion-spacing-0)',
                start: 'var(--ion-spacing-0)',
              },
            },

            trailing: {
              margin: {
                top: 'var(--ion-spacing-0)',
                end: 'var(--ion-spacing-0)',
                bottom: 'var(--ion-spacing-0)',
                start: '0.1961em',
              },
            },
          },

          iconOnly: {
            padding: {
              top: 'var(--ion-spacing-0)',
              end: 'var(--ion-spacing-0)',
              bottom: 'var(--ion-spacing-0)',
              start: 'var(--ion-spacing-0)',
            },

            icon: {
              font: {
                /**
                 * The values were provided through a native iOS app.
                 * min font size: 15px, default font size: 18px, max font size: 43px
                 * The `em` is relative to the button's font size, not the root, so it can't use `dynamicFontClamp`
                 */
                size: clamp('15.12px', '1.0588em', '43.056px'),
              },
            },
          },

          spinner: {
            // `medium`, the default, matches the icon; the other sizes keep their standalone ratio to it
            size: {
              xsmall: {
                height: '0.6857em',
                width: '0.6857em',
              },

              small: {
                height: '0.8571em',
                width: '0.8571em',
              },

              medium: {
                height: '1.2em',
                width: '1.2em',
              },

              large: {
                height: '1.5429em',
                width: '1.5429em',
              },

              xlarge: {
                height: '2.0571em',
                width: '2.0571em',
              },
            },
          },

          badge: {
            leading: {
              margin: {
                top: 'var(--ion-spacing-0)',
                end: 'var(--ion-spacing-xxs)',
                bottom: 'var(--ion-spacing-0)',
                start: 'var(--ion-spacing-0)',
              },
            },

            trailing: {
              margin: {
                top: 'var(--ion-spacing-0)',
                end: 'var(--ion-spacing-0)',
                bottom: 'var(--ion-spacing-0)',
                start: 'var(--ion-spacing-xxs)',
              },
            },
          },
        },

        large: {
          min: {
            height: clamp('46px', '2.9412em', '78px'),
          },

          padding: {
            top: '14px',
            end: '1.1765em',
            bottom: '14px',
            start: '1.1765em',
          },

          font: {
            size: dynamicFontMax(global.root, 3, 17),
          },

          icon: {
            font: {
              size: '1.2em',
            },

            leading: {
              margin: {
                top: 'var(--ion-spacing-0)',
                end: '0.1961em',
                bottom: 'var(--ion-spacing-0)',
                start: 'var(--ion-spacing-0)',
              },
            },

            trailing: {
              margin: {
                top: 'var(--ion-spacing-0)',
                end: 'var(--ion-spacing-0)',
                bottom: 'var(--ion-spacing-0)',
                start: '0.1961em',
              },
            },
          },

          iconOnly: {
            padding: {
              top: 'var(--ion-spacing-0)',
              end: 'var(--ion-spacing-0)',
              bottom: 'var(--ion-spacing-0)',
              start: 'var(--ion-spacing-0)',
            },

            icon: {
              font: {
                /**
                 * The values were provided through a native iOS app.
                 * min font size: 15px, default font size: 18px, max font size: 43px
                 * The `em` is relative to the button's font size, not the root, so it can't use `dynamicFontClamp`
                 */
                size: clamp('15.12px', '1.0588em', '43.056px'),
              },
            },
          },

          spinner: {
            // `medium`, the default, matches the icon; the other sizes keep their standalone ratio to it
            size: {
              xsmall: {
                height: '0.6857em',
                width: '0.6857em',
              },

              small: {
                height: '0.8571em',
                width: '0.8571em',
              },

              medium: {
                height: '1.2em',
                width: '1.2em',
              },

              large: {
                height: '1.5429em',
                width: '1.5429em',
              },

              xlarge: {
                height: '2.0571em',
                width: '2.0571em',
              },
            },
          },

          badge: {
            leading: {
              margin: {
                top: 'var(--ion-spacing-0)',
                end: 'var(--ion-spacing-xxs)',
                bottom: 'var(--ion-spacing-0)',
                start: 'var(--ion-spacing-0)',
              },
            },

            trailing: {
              margin: {
                top: 'var(--ion-spacing-0)',
                end: 'var(--ion-spacing-0)',
                bottom: 'var(--ion-spacing-0)',
                start: 'var(--ion-spacing-xxs)',
              },
            },
          },
        },
      },

      // Shapes
      shape: {
        crisp: {
          border: {
            radius: 'var(--ion-radii-xxs)',
          },
        },

        soft: {
          border: {
            radius: 'var(--ion-radii-xs)',
          },
        },

        round: {
          border: {
            radius: 'var(--ion-radii-xxxxl)',
          },
        },

        rectangular: {
          border: {
            radius: 'var(--ion-radii-xxxxs)',
          },
        },
      },
    },

    // Parents that theme the buttons they contain
    IonDatetime: {
      IonButton: {
        margin: {
          top: 'var(--ion-spacing-0)',
          end: 'var(--ion-spacing-xxxs)',
          bottom: 'var(--ion-spacing-0)',
          start: 'var(--ion-spacing-xxxs)',
        },

        size: {
          medium: {
            min: {
              height: 'var(--ion-scaling-md)',
            },

            padding: {
              top: 'var(--ion-spacing-75)',
              end: '5px',
              bottom: 'var(--ion-spacing-75)',
              start: '5px',
            },

            font: {
              size: dynamicFontClamp(global.root, 1, 17, 1.24),
            },
          },
        },

        hue: {
          bold: {
            solid: {
              default: {
                font: {
                  weight: 'var(--ion-font-weight-normal)',
                },
              },
            },

            outline: {
              default: {
                font: {
                  weight: 'var(--ion-font-weight-normal)',
                },
              },
            },

            clear: {
              default: {
                font: {
                  weight: 'var(--ion-font-weight-normal)',
                },
              },
            },
          },
        },
      },
    },

    IonToolbar: {
      // In a toolbar, a disabled button keeps its colors and fades
      IonButton: {
        hue: {
          bold: {
            solid: {
              disabled: {
                background: 'var(--ion-button-hue-bold-solid-default-background)',
                color: 'var(--ion-button-hue-bold-solid-default-color)',

                opacity: '0.5',
              },

              semantic: {
                disabled: {
                  background: 'var(--ion-button-hue-bold-solid-semantic-default-background)',
                  color: 'var(--ion-button-hue-bold-solid-semantic-default-color)',
                },
              },
            },

            outline: {
              disabled: {
                border: {
                  color: 'var(--ion-button-hue-bold-outline-default-border-color)',
                },

                color: 'var(--ion-button-hue-bold-outline-default-color)',

                opacity: '0.5',
              },

              semantic: {
                disabled: {
                  border: {
                    color: 'var(--ion-button-hue-bold-outline-semantic-default-border-color)',
                  },

                  color: 'var(--ion-button-hue-bold-outline-semantic-default-color)',
                },
              },
            },

            clear: {
              disabled: {
                color: 'var(--ion-button-hue-bold-clear-default-color)',

                opacity: '0.5',
              },

              semantic: {
                disabled: {
                  color: 'var(--ion-button-hue-bold-clear-semantic-default-color)',
                },
              },
            },
          },
        },
      },

      IonButtons: {
        IonButton: {
          // Buttons in a toolbar use a larger font and a regular weight
          size: {
            medium: {
              font: {
                size: dynamicFontClamp(global.root, 1, 17, 1.24),
              },
            },
          },

          shape: {
            soft: {
              border: {
                radius: 'var(--ion-radii-xxs)',
              },
            },

            rectangular: {
              border: {
                radius: 'var(--ion-radii-xxs)',
              },
            },
          },

          hue: {
            bold: {
              solid: {
                default: {
                  font: {
                    weight: 'var(--ion-font-weight-normal)',
                  },
                },
              },

              outline: {
                default: {
                  font: {
                    weight: 'var(--ion-font-weight-normal)',
                  },
                },
              },

              clear: {
                default: {
                  font: {
                    weight: 'var(--ion-font-weight-normal)',
                  },
                },
              },
            },
          },
        },
      },

      // In a toolbar without a color
      default: {
        IonButton: {
          hue: {
            bold: {
              solid: {
                default: {
                  background: `var(--ion-toolbar-color, ${ionColor('primary', 'base')})`,
                  color: `var(--ion-toolbar-background, ${ionColor('primary', 'contrast')})`,
                },

                focus: {
                  color: `var(--ion-toolbar-background, ${ionColor('primary', 'contrast')})`,
                },

                // A solid button lightens the toolbar color on hover
                hover: {
                  background: overlay(
                    `var(--ion-toolbar-color, ${ionColor('primary', 'base')})`,
                    'rgba(255, 255, 255, 0.1)'
                  ),
                  color: `var(--ion-toolbar-background, ${ionColor('primary', 'contrast')})`,
                },

                activated: {
                  color: `var(--ion-toolbar-background, ${ionColor('primary', 'contrast')})`,
                },
              },

              outline: {
                default: {
                  color: `var(--ion-toolbar-color, ${ionColor('primary', 'base')})`,

                  border: {
                    color: `var(--ion-toolbar-color, ${ionColor('primary', 'base')})`,
                  },
                },

                focus: {
                  color: `var(--ion-toolbar-color, ${ionColor('primary', 'base')})`,
                },

                hover: {
                  color: `var(--ion-toolbar-color, ${ionColor('primary', 'base')})`,
                },

                // A pressed outline button fills with the toolbar color
                activated: {
                  background: `var(--ion-toolbar-color, ${ionColor('primary', 'base')})`,
                },
              },

              clear: {
                default: {
                  color: `var(--ion-toolbar-color, ${ionColor('primary', 'foreground')})`,
                },

                focus: {
                  color: `var(--ion-toolbar-color, ${ionColor('primary', 'foreground')})`,
                },

                hover: {
                  color: `var(--ion-toolbar-color, ${ionColor('primary', 'foreground')})`,
                },

                activated: {
                  color: `var(--ion-toolbar-color, ${ionColor('primary', 'foreground')})`,
                },
              },
            },
          },
        },

        IonButtons: {
          IonButton: {
            hue: {
              bold: {
                solid: {
                  focus: {
                    background: overlay(
                      `var(--ion-toolbar-color, ${ionColor('primary', 'base')})`,
                      'rgba(0, 0, 0, 0.12)'
                    ),
                  },

                  activated: {
                    background: overlay(
                      `var(--ion-toolbar-color, ${ionColor('primary', 'base')})`,
                      'rgba(0, 0, 0, 0.12)'
                    ),
                  },
                },

                // Outline and clear tints stay primary, since `--ion-toolbar-color` has no `-rgb` variable to tint with
                outline: {
                  focus: {
                    background: ionColor('primary', 'base', { alpha: 0.1 }),
                  },

                  hover: {
                    background: 'transparent',
                  },
                },

                clear: {
                  focus: {
                    background: ionColor('primary', 'base', { alpha: 0.1 }),
                  },

                  hover: {
                    background: 'transparent',
                  },

                  activated: {
                    background: 'transparent',
                  },
                },
              },
            },
          },
        },
      },

      // In a toolbar with a color
      semantic: {
        IonButtons: {
          IonButton: {
            hue: {
              bold: {
                solid: {
                  default: {
                    background: currentColor('contrast'),
                    color: currentColor('base'),
                  },

                  focus: {
                    background: overlay(currentColor('contrast'), 'rgba(0, 0, 0, 0.12)'),
                    color: currentColor('base'),
                  },

                  hover: {
                    background: overlay(currentColor('contrast'), currentColor('base', { alpha: 0.45 })),
                    color: currentColor('base'),
                  },

                  activated: {
                    background: overlay(currentColor('contrast'), 'rgba(0, 0, 0, 0.12)'),
                    color: currentColor('base'),
                  },
                },

                outline: {
                  default: {
                    background: 'transparent',
                    color: 'currentColor',

                    border: {
                      color: 'currentColor',
                    },
                  },

                  focus: {
                    background: currentColor('contrast', { alpha: 0.1 }),
                    color: currentColor('contrast'),
                  },

                  hover: {
                    background: 'transparent',
                    color: 'currentColor',
                  },

                  activated: {
                    background: currentColor('contrast'),
                    color: currentColor('base'),
                  },
                },

                clear: {
                  default: {
                    background: 'transparent',
                    color: 'currentColor',

                    border: {
                      color: 'currentColor',
                    },
                  },

                  focus: {
                    background: currentColor('contrast', { alpha: 0.1 }),
                    color: currentColor('contrast'),
                  },

                  hover: {
                    background: 'transparent',
                    color: 'currentColor',
                  },

                  activated: {
                    background: 'transparent',
                    color: currentColor('contrast'),
                  },
                },
              },

              // Subtle text uses `foreground`, which can't be read on the toolbar's color, so outline and clear match bold
              subtle: {
                outline: {
                  default: {
                    background: 'transparent',
                    color: 'currentColor',

                    border: {
                      color: 'currentColor',
                    },
                  },

                  focus: {
                    background: currentColor('contrast', { alpha: 0.1 }),
                    color: currentColor('contrast'),
                  },

                  hover: {
                    background: 'transparent',
                    color: 'currentColor',
                  },

                  activated: {
                    background: currentColor('contrast'),
                    color: currentColor('base'),
                  },
                },

                clear: {
                  default: {
                    background: 'transparent',
                    color: 'currentColor',

                    border: {
                      color: 'currentColor',
                    },
                  },

                  focus: {
                    background: currentColor('contrast', { alpha: 0.1 }),
                    color: currentColor('contrast'),
                  },

                  hover: {
                    background: 'transparent',
                    color: 'currentColor',
                  },

                  activated: {
                    background: 'transparent',
                    color: currentColor('contrast'),
                  },
                },
              },
            },
          },
        },
      },
    },

    IonChip: {
      margin: {
        top: 'var(--ion-spacing-xxs)',
        end: 'var(--ion-spacing-xxs)',
        bottom: 'var(--ion-spacing-xxs)',
        start: 'var(--ion-spacing-xxs)',
      },

      // Sizes
      size: {
        small: {
          padding: {
            top: 'var(--ion-spacing-75)',
            end: 'var(--ion-spacing-sm)',
            bottom: 'var(--ion-spacing-75)',
            start: 'var(--ion-spacing-sm)',
          },

          letterSpacing: '-0.006em',

          min: {
            height: 'var(--ion-scaling-xs)',
          },

          font: {
            size: clamp(
              'var(--ion-font-size-xs)',
              `${(components.chip.font.size - 2) / global.root}rem`,
              'var(--ion-font-size-xl)'
            ),
          },

          line: {
            height: `${18 / (components.chip.font.size - 2)}`,
          },

          icon: {
            font: {
              size: `${20 / components.chip.font.size}em`,
            },
          },

          avatar: {
            leading: {
              margin: {
                top: '-4px',
                end: 'var(--ion-spacing-sm)',
                bottom: '-4px',
                start: '-6px',
              },
            },

            // The avatar's own sizes are fixed, so these scale each one
            // with the chip's text, as the label and icon do
            size: {
              xxsmall: {
                height: `calc(${16 / (components.chip.font.size - 2)} * var(--ion-chip-size-small-font-size))`,
                width: `calc(${16 / (components.chip.font.size - 2)} * var(--ion-chip-size-small-font-size))`,
              },

              xsmall: {
                height: `calc(${24 / (components.chip.font.size - 2)} * var(--ion-chip-size-small-font-size))`,
                width: `calc(${24 / (components.chip.font.size - 2)} * var(--ion-chip-size-small-font-size))`,
              },

              small: {
                height: `calc(${30 / (components.chip.font.size - 2)} * var(--ion-chip-size-small-font-size))`,
                width: `calc(${30 / (components.chip.font.size - 2)} * var(--ion-chip-size-small-font-size))`,
              },

              medium: {
                height: `calc(${36 / (components.chip.font.size - 2)} * var(--ion-chip-size-small-font-size))`,
                width: `calc(${36 / (components.chip.font.size - 2)} * var(--ion-chip-size-small-font-size))`,
              },

              large: {
                height: `calc(${44 / (components.chip.font.size - 2)} * var(--ion-chip-size-small-font-size))`,
                width: `calc(${44 / (components.chip.font.size - 2)} * var(--ion-chip-size-small-font-size))`,
              },

              xlarge: {
                height: `calc(${52 / (components.chip.font.size - 2)} * var(--ion-chip-size-small-font-size))`,
                width: `calc(${52 / (components.chip.font.size - 2)} * var(--ion-chip-size-small-font-size))`,
              },
            },

            trailing: {
              margin: {
                top: '-4px',
                end: '-6px',
                bottom: '-4px',
                start: 'var(--ion-spacing-sm)',
              },
            },
          },
        },

        large: {
          padding: {
            top: 'var(--ion-spacing-xxs)',
            end: 'var(--ion-spacing-250)',
            bottom: 'var(--ion-spacing-xxs)',
            start: 'var(--ion-spacing-250)',
          },

          letterSpacing: '-0.016em',

          min: {
            height: 'var(--ion-scaling-sm)',
          },

          font: {
            size: clamp('13px', `${components.chip.font.size / global.root}rem`, '22px'),
          },

          line: {
            height: `${20 / components.chip.font.size}`,
          },

          icon: {
            font: {
              size: `${20 / components.chip.font.size}em`,
            },
          },

          avatar: {
            leading: {
              margin: {
                top: '-4px',
                end: 'var(--ion-spacing-sm)',
                bottom: '-4px',
                start: '-8px',
              },
            },

            // The avatar's own sizes are fixed, so these scale each one
            // with the chip's text, as the label and icon do
            size: {
              xxsmall: {
                height: `calc(${16 / components.chip.font.size} * var(--ion-chip-size-large-font-size))`,
                width: `calc(${16 / components.chip.font.size} * var(--ion-chip-size-large-font-size))`,
              },

              xsmall: {
                height: `calc(${24 / components.chip.font.size} * var(--ion-chip-size-large-font-size))`,
                width: `calc(${24 / components.chip.font.size} * var(--ion-chip-size-large-font-size))`,
              },

              small: {
                height: `calc(${30 / components.chip.font.size} * var(--ion-chip-size-large-font-size))`,
                width: `calc(${30 / components.chip.font.size} * var(--ion-chip-size-large-font-size))`,
              },

              medium: {
                height: `calc(${36 / components.chip.font.size} * var(--ion-chip-size-large-font-size))`,
                width: `calc(${36 / components.chip.font.size} * var(--ion-chip-size-large-font-size))`,
              },

              large: {
                height: `calc(${44 / components.chip.font.size} * var(--ion-chip-size-large-font-size))`,
                width: `calc(${44 / components.chip.font.size} * var(--ion-chip-size-large-font-size))`,
              },

              xlarge: {
                height: `calc(${52 / components.chip.font.size} * var(--ion-chip-size-large-font-size))`,
                width: `calc(${52 / components.chip.font.size} * var(--ion-chip-size-large-font-size))`,
              },
            },

            trailing: {
              margin: {
                top: '-4px',
                end: '-8px',
                bottom: '-4px',
                start: 'var(--ion-spacing-sm)',
              },
            },
          },
        },
      },

      // States
      state: {
        disabled: {
          opacity: '0.5',
        },
      },

      // Shapes
      shape: {
        soft: {
          border: {
            radius: 'var(--ion-radii-md)',
          },
        },

        round: {
          border: {
            radius: 'var(--ion-radii-xxxxl)',
          },
        },

        rectangular: {
          border: {
            radius: 'var(--ion-radii-xxxxs)',
          },
        },
      },

      // Hues
      hue: {
        bold: {
          solid: {
            // Default non-semantic states
            default: {
              background: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.12),
              color: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.87),
            },

            hover: {
              background: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.16),
            },

            focus: {
              background: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.16),
            },

            activated: {
              background: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.2),
            },

            // Any of the semantic colors like primary, secondary, etc.
            semantic: {
              default: {
                background: currentColor('base', { alpha: 0.15 }),
                color: currentColor('shade'),
              },

              hover: {
                background: currentColor('base', { alpha: 0.19 }),
              },

              focus: {
                background: currentColor('base', { alpha: 0.19 }),
              },

              activated: {
                background: currentColor('base', { alpha: 0.23 }),
              },
            },
          },

          outline: {
            // Default non-semantic states
            default: {
              background: 'transparent',
              color: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.87),

              border: {
                color: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.32),
                style: 'solid',
                width: 'var(--ion-border-width-xxs)',
              },
            },

            hover: {
              background: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.04),
            },

            focus: {
              background: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.04),
            },

            activated: {
              background: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.08),
            },

            // Any of the semantic colors like primary, secondary, etc.
            semantic: {
              default: {
                background: 'transparent',
                color: currentColor('shade'),

                border: {
                  color: currentColor('base', { alpha: 0.32 }),
                  style: 'solid',
                  width: 'var(--ion-border-width-xxs)',
                },
              },

              hover: {
                background: currentColor('base', { alpha: 0.12 }),
              },

              focus: {
                background: currentColor('base', { alpha: 0.12 }),
              },

              activated: {
                background: currentColor('base', { alpha: 0.16 }),
              },
            },
          },
        },

        subtle: {
          solid: {
            // Default non-semantic states
            default: {
              background: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.05),
              color: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.8),
            },

            hover: {
              background: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.1),
            },

            focus: {
              background: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.1),
            },

            activated: {
              background: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.14),
            },

            // Any of the semantic colors like primary, secondary, etc.
            semantic: {
              default: {
                background: currentColor('base', { subtle: true }),
                color: currentColor('contrast', { subtle: true }),
              },

              hover: {
                background: currentColor('base', { alpha: 0.6, subtle: true }),
              },

              focus: {
                background: currentColor('base', { alpha: 0.6, subtle: true }),
              },

              activated: {
                background: currentColor('base', { alpha: 0.8, subtle: true }),
              },
            },
          },

          outline: {
            // Default non-semantic states
            default: {
              background: 'transparent',
              color: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.8),

              border: {
                color: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.16),
                style: 'solid',
                width: 'var(--ion-border-width-xxs)',
              },
            },

            hover: {
              background: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.04),
            },

            focus: {
              background: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.04),
            },

            activated: {
              background: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.04),
            },

            // Any of the semantic colors like primary, secondary, etc.
            semantic: {
              default: {
                background: 'transparent',
                color: currentColor('contrast', { subtle: true }),

                border: {
                  color: currentColor('base', { alpha: 0.12 }),
                  style: 'solid',
                  width: 'var(--ion-border-width-xxs)',
                },
              },

              hover: {
                background: currentColor('base', { alpha: 0.6, subtle: true }),
              },

              focus: {
                background: currentColor('base', { alpha: 0.6, subtle: true }),
              },

              activated: {
                background: currentColor('base', { alpha: 0.8, subtle: true }),
              },
            },
          },
        },
      },

      icon: {
        color: rgba('var(--ion-text-color-rgb, 0, 0, 0)', 0.54),

        leading: {
          margin: {
            top: '-4px',
            end: 'var(--ion-spacing-xxs)',
            bottom: '-4px',
            start: '-4px',
          },
        },

        trailing: {
          margin: {
            top: '-4px',
            end: '-4px',
            bottom: '-4px',
            start: 'var(--ion-spacing-xxs)',
          },
        },
      },
    },

    IonCol: {
      breakpoint: {
        xs: {
          padding: {
            bottom: '5px',
            end: '5px',
            start: '5px',
            top: '5px',
          },
        },

        sm: {
          padding: {
            bottom: '5px',
            end: '5px',
            start: '5px',
            top: '5px',
          },
        },

        md: {
          padding: {
            bottom: '5px',
            end: '5px',
            start: '5px',
            top: '5px',
          },
        },

        lg: {
          padding: {
            bottom: '5px',
            end: '5px',
            start: '5px',
            top: '5px',
          },
        },

        xl: {
          padding: {
            bottom: '5px',
            end: '5px',
            start: '5px',
            top: '5px',
          },
        },

        xxl: {
          padding: {
            bottom: '5px',
            end: '5px',
            start: '5px',
            top: '5px',
          },
        },
      },
    },

    IonContent: {
      default: {
        background: baseColors.backgroundColor,
      },

      semantic: {
        default: {
          background: currentColor('base'),
          color: currentColor('contrast'),
        },
      },

      font: {
        family: 'var(--ion-font-family)',
      },

      overflow: 'auto',

      padding: {
        bottom: 'var(--ion-spacing-0)',
        end: 'var(--ion-spacing-0)',
        start: 'var(--ion-spacing-0)',
        top: 'var(--ion-spacing-0)',
      },
    },

    IonDivider: {
      color: '#c6c6c8',

      // One screen pixel at each density, like native iOS separators.
      mediaQuery: {
        min: {
          resolution: {
            '2dppx': {
              thickness: '0.5px',
            },

            '3dppx': {
              thickness: '0.3334px',
            },
          },
        },
      },

      spacing: {
        xxsmall: {
          margin: {
            bottom: 'var(--ion-spacing-xxs)',
            top: 'var(--ion-spacing-xxs)',
          },
        },

        xsmall: {
          margin: {
            bottom: 'var(--ion-spacing-sm)',
            top: 'var(--ion-spacing-sm)',
          },
        },

        small: {
          margin: {
            bottom: 'var(--ion-spacing-md)',
            top: 'var(--ion-spacing-md)',
          },
        },

        medium: {
          margin: {
            bottom: 'var(--ion-spacing-lg)',
            top: 'var(--ion-spacing-lg)',
          },
        },

        large: {
          margin: {
            bottom: 'var(--ion-spacing-xxl)',
            top: 'var(--ion-spacing-xxl)',
          },
        },

        xlarge: {
          margin: {
            bottom: 'var(--ion-spacing-xxxxl)',
            top: 'var(--ion-spacing-xxxxl)',
          },
        },

        xxlarge: {
          margin: {
            bottom: 'var(--ion-spacing-1000)',
            top: 'var(--ion-spacing-1000)',
          },
        },
      },

      thickness: 'var(--ion-border-width-xxs)',
    },

    IonGallery: {
      gap: 'var(--ion-spacing-lg)',
    },

    IonGrid: {
      breakpoint: {
        xs: {
          padding: {
            bottom: '5px',
            end: '5px',
            start: '5px',
            top: '5px',
          },

          width: '100%',
        },

        sm: {
          padding: {
            bottom: '5px',
            end: '5px',
            start: '5px',
            top: '5px',
          },

          width: '540px',
        },

        md: {
          padding: {
            bottom: '5px',
            end: '5px',
            start: '5px',
            top: '5px',
          },

          width: '720px',
        },

        lg: {
          padding: {
            bottom: '5px',
            end: '5px',
            start: '5px',
            top: '5px',
          },

          width: '960px',
        },

        xl: {
          padding: {
            bottom: '5px',
            end: '5px',
            start: '5px',
            top: '5px',
          },

          width: '1140px',
        },

        xxl: {
          padding: {
            bottom: '5px',
            end: '5px',
            start: '5px',
            top: '5px',
          },

          width: '1320px',
        },
      },

      columns: 12,
    },

    IonItemDivider: {
      background: `var(--ion-background-color-step-100, ${mix(baseColors.black, baseColors.white, '90%')})`,
      color: `var(--ion-text-color-step-150, ${mix(baseColors.white, baseColors.black, '85%')})`,
      min: {
        height: 'var(--ion-scaling-sm)',
      },

      padding: {
        top: 'var(--ion-spacing-0)',
        end: 'var(--ion-spacing-0)',
        bottom: 'var(--ion-spacing-0)',
        start: components.item.padding.start,
      },

      inner: {
        padding: {
          top: 'var(--ion-spacing-0)',
          end: `calc(${components.item.padding.end} * 0.5)`,
          bottom: 'var(--ion-spacing-0)',
          start: 'var(--ion-spacing-0)',
        },
      },

      font: {
        size: dynamicFont(global.root, 17),
        weight: 'var(--ion-font-weight-semi-bold)',
      },

      icon: {
        start: {
          slotted: {
            margin: {
              top: components.item.icon.slot.margin.top,
              bottom: components.item.icon.slot.margin.bottom,
            },
          },
        },

        end: {
          slotted: {
            margin: {
              top: components.item.icon.slot.margin.top,
              bottom: components.item.icon.slot.margin.bottom,
            },
          },
        },
      },

      paragraph: {
        color: components.item.paragraph.color,
        overflow: 'inherit',

        margin: {
          top: components.item.paragraph.margin.top,
          end: components.item.paragraph.margin.end,
          bottom: components.item.paragraph.margin.bottom,
          start: components.item.paragraph.margin.start,
        },

        font: {
          size: components.item.paragraph.font.size,
        },

        text: {
          overflow: 'inherit',
        },

        trailing: {
          margin: {
            bottom: 'var(--ion-spacing-0)',
          },
        },
      },
    },

    IonNote: {
      font: {
        family: 'var(--ion-font-family)',
        size: dynamicFontMin(global.root, 0.875, 17),
      },

      hue: {
        bold: {
          default: {
            color: `var(--ion-text-color-step-650, ${mix(baseColors.white, baseColors.black, '35%')})`,
          },

          semantic: {
            default: {
              color: currentColor('foreground'),
            },
          },
        },

        subtle: {
          default: {
            color: `var(--ion-text-color-step-650, ${mix(baseColors.white, baseColors.black, '35%')})`,
          },

          semantic: {
            default: {
              color: currentColor('foreground', { subtle: true }),
            },
          },
        },
      },

      letterSpacing: '-0.0235em',

      line: {
        height: '1.294',
      },
    },

    IonProgressBar: {
      height: 'var(--ion-scaling-100)',

      indeterminate: {
        progress: {
          default: {
            background: ionColor('primary', 'base'),
          },

          semantic: {
            default: {
              background: currentColor('base'),
            },
          },
        },

        buffer: {
          bar: {
            default: {
              background: ionColor('primary', 'base', { alpha: 0.3 }),
            },

            solid: {
              default: {
                background: `var(--ion-background-color-step-100, ${mix(baseColors.black, baseColors.white, '90%')})`,
              },
            },
          },
        },
      },

      determinate: {
        progress: {
          default: {
            background: ionColor('primary', 'base'),
          },

          semantic: {
            default: {
              background: currentColor('base'),
            },
          },
        },

        buffer: {
          bar: {
            default: {
              background: ionColor('primary', 'base', { alpha: 0.3 }),
            },

            solid: {
              default: {
                background: `var(--ion-background-color-step-100, ${mix(baseColors.black, baseColors.white, '90%')})`,
              },
            },
          },

          circles: {
            default: {
              background: ionColor('primary', 'base', { alpha: 0.3 }),
            },

            semantic: {
              default: {
                background: currentColor('base', { alpha: 0.3 }),
              },
            },
          },
        },
      },

      shape: {
        round: {
          border: {
            radius: 'var(--ion-radii-xxxxl)',
          },
        },

        rectangular: {
          border: {
            radius: 'var(--ion-radii-xxxxs)',
          },
        },
      },
    },

    IonRippleEffect: {
      opacity: '0.16',
    },

    IonRouterLink: {
      hue: {
        bold: {
          default: {
            color: ionColor('primary', 'foreground'),
          },

          focus: {
            background: ionColor('primary', 'base', { alpha: 0.1 }),
          },

          semantic: {
            default: {
              color: currentColor('foreground'),
            },

            focus: {
              background: currentColor('base', { alpha: 0.1 }),
            },
          },
        },

        subtle: {
          default: {
            color: ionColor('primary', 'foreground', { subtle: true }),
          },

          focus: {
            background: ionColor('primary', 'base', { alpha: 0.1 }),
          },

          semantic: {
            default: {
              color: currentColor('foreground', { subtle: true }),
            },

            focus: {
              background: currentColor('base', { alpha: 0.1 }),
            },
          },
        },
      },

      state: {
        focus: {
          border: {
            radius: 'var(--ion-radii-xxs)',
          },

          padding: {
            top: 'var(--ion-spacing-xxxs)',
            end: 'var(--ion-spacing-xxs)',
            bottom: 'var(--ion-spacing-xxxs)',
            start: 'var(--ion-spacing-xxs)',
          },
        },
      },
    },

    IonRow: {
      gap: 'var(--ion-spacing-0)',
    },

    IonSkeletonText: {
      animated: {
        background: {
          alpha: 0.135,
          rgb: baseColors.textColorRgb,
        },
      },

      default: {
        background: {
          alpha: 0.065,
          rgb: baseColors.textColorRgb,
        },
      },

      line: {
        height: 'var(--ion-scaling-250)',
      },

      margin: {
        bottom: 'var(--ion-spacing-xxs)',
        top: 'var(--ion-spacing-xxs)',
      },
    },

    IonSpinner: {
      color: 'var(--ion-text-color, #000)',

      lines: {
        stroke: {
          width: '7px',
        },

        small: {
          stroke: {
            width: '7px',
          },
        },

        sharp: {
          stroke: {
            width: 'var(--ion-scaling-100)',
          },

          small: {
            stroke: {
              width: 'var(--ion-scaling-100)',
            },
          },
        },
      },

      circular: {
        stroke: {
          width: '5.6',
        },
      },

      crescent: {
        stroke: {
          width: 'var(--ion-scaling-100)',
        },
      },

      dots: {
        stroke: {
          width: 'var(--ion-scaling-0)',
        },
      },

      // Sizes
      size: {
        xsmall: {
          width: 'var(--ion-scaling-400)',
          height: 'var(--ion-scaling-400)',
        },

        small: {
          width: 'var(--ion-scaling-xxs)',
          height: 'var(--ion-scaling-xxs)',
        },

        medium: {
          width: 'var(--ion-scaling-sm)',
          height: 'var(--ion-scaling-sm)',
        },

        large: {
          width: 'var(--ion-scaling-lg)',
          height: 'var(--ion-scaling-lg)',
        },

        xlarge: {
          width: 'var(--ion-scaling-xxxl)',
          height: 'var(--ion-scaling-xxxl)',
        },
      },
    },

    IonText: {
      hue: {
        bold: {
          semantic: {
            default: {
              color: currentColor('foreground'),
            },
          },
        },

        subtle: {
          semantic: {
            default: {
              color: currentColor('foreground', { subtle: true }),
            },
          },
        },
      },
    },

    IonThumbnail: {
      height: 'var(--ion-scaling-xxxl)',
      width: 'var(--ion-scaling-xxxl)',

      border: {
        radius: 'var(--ion-radii-xxxxs)',
      },
    },

    IonTitle: {
      hue: {
        bold: {
          semantic: {
            default: {
              color: currentColor('foreground'),
            },
          },
        },

        subtle: {
          semantic: {
            default: {
              color: currentColor('foreground', { subtle: true }),
            },
          },
        },
      },

      // TODO(FW-6864): remove when ion-toolbar titlePlacement works in every theme (ios center, md start)
      position: {
        top: 'var(--ion-spacing-0)',
        start: 'var(--ion-spacing-0)',
      },

      size: {
        small: {
          // TODO(FW-6864): remove when ion-toolbar titlePlacement works in every theme (ios center, md start)
          position: 'relative',

          font: {
            size: dynamicFontMax(global.root, 1.8, 13),
            weight: 'var(--ion-font-weight-normal)',
          },

          padding: {
            top: 'var(--ion-spacing-xs)',
            end: 'var(--ion-spacing-lg)',
            bottom: 'var(--ion-spacing-lg)',
            start: 'var(--ion-spacing-lg)',
          },

          text: {
            align: 'center',
          },
        },

        medium: {
          // TODO(FW-6864): remove when ion-toolbar titlePlacement works in every theme (ios center, md start)
          position: 'absolute',

          font: {
            size: dynamicFontMax(global.root, 1.2, 17),
            weight: 'var(--ion-font-weight-semi-bold)',
          },

          // TODO(FW-6864): ios side padding changes when ion-toolbar titlePlacement works in every theme
          padding: {
            top: 'var(--padding-top)',
            end: '90px',
            bottom: 'var(--padding-bottom)',
            start: '90px',
          },

          text: {
            align: 'center',
          },
        },

        large: {
          align: {
            items: 'flex-end',
          },

          font: {
            size: dynamicFontMax(global.root, 1.8, 34),
            weight: 'var(--ion-font-weight-bold)',
          },

          padding: {
            top: 'var(--ion-spacing-xxxs)',
            end: 'var(--ion-spacing-md)',
            bottom: 'var(--ion-spacing-xxs)',
            start: 'var(--ion-spacing-md)',
          },

          text: {
            align: 'start',
          },
        },
      },
    },
  },
};
