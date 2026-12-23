import type { IonAvatarConfig, IonAvatarRecipe } from '../components/avatar/avatar.interface';
import type { IonBackdropRecipe } from '../components/backdrop/backdrop.interface';
import type { IonBadgeConfig, IonBadgeRecipe } from '../components/badge/badge.interface';
import type { IonButtonConfig, IonButtonRecipe } from '../components/button/button.interface';
import type { IonChipConfig, IonChipRecipe } from '../components/chip/chip.interface';
import type { IonColRecipe } from '../components/col/col.interface';
import type { IonContentRecipe } from '../components/content/content.interface';
import type { IonDividerConfig, IonDividerRecipe } from '../components/divider/divider.interface';
import type { IonGalleryRecipe } from '../components/gallery/gallery.interface';
import type { IonGridRecipe } from '../components/grid/grid.interface';
import type { IonItemDividerRecipe } from '../components/item-divider/item-divider.interface';
import type { IonNoteConfig, IonNoteRecipe } from '../components/note/note.interface';
import type { IonProgressBarConfig, IonProgressBarRecipe } from '../components/progress-bar/progress-bar.interface';
import type { IonRippleEffectRecipe } from '../components/ripple-effect/ripple-effect.interface';
import type { IonRouterLinkConfig, IonRouterLinkRecipe } from '../components/router-link/router-link.interface';
import type { IonRowRecipe } from '../components/row/row.interface';
import type { IonSkeletonTextRecipe } from '../components/skeleton-text/skeleton-text.interface';
import type { IonSpinnerConfig, IonSpinnerRecipe } from '../components/spinner/spinner.interface';
import type { IonTextConfig, IonTextRecipe } from '../components/text/text.interface';
import type { IonThumbnailRecipe } from '../components/thumbnail/thumbnail.interface';
import type { IonTitleConfig, IonTitleRecipe } from '../components/title/title.interface';
import type { IonicConfig as IonicGlobalConfig } from '../utils/config';

// Platform-specific theme
export type PlatformTheme = Omit<BaseTheme, 'ios' | 'md'>;

// Base tokens for all palettes
export type BaseTheme = {
  // GLOBAL THEME TOKENS
  backgroundColor?: string;
  backgroundColorRgb?: string;
  textColor?: string;
  textColorRgb?: string;
  backgroundColorStep?: NumberStringKeys;
  textColorStep?: NumberStringKeys;

  // TODO(FW-6864): Remove once IonToolbar themes are added
  toolbar?: any;

  // SPACE TOKENS
  spacing?: {
    0?: string;
    25?: string;
    50?: string;
    75?: string;
    100?: string;
    150?: string;
    200?: string;
    250?: string;
    300?: string;
    350?: string;
    400?: string;
    450?: string;
    500?: string;
    550?: string;
    600?: string;
    650?: string;
    700?: string;
    750?: string;
    800?: string;
    850?: string;
    900?: string;
    950?: string;
    1000?: string;
    1050?: string;
    1100?: string;
    1150?: string;
    1200?: string;
    xxxxs?: string;
    xxxs?: string;
    xxs?: string;
    xs?: string;
    sm?: string;
    md?: string;
    lg?: string;
    xl?: string;
    xxl?: string;
    xxxl?: string;
    xxxxl?: string;
  };

  scaling?: {
    0?: string;
    25?: string;
    50?: string;
    75?: string;
    100?: string;
    150?: string;
    200?: string;
    250?: string;
    300?: string;
    350?: string;
    400?: string;
    450?: string;
    500?: string;
    550?: string;
    600?: string;
    650?: string;
    700?: string;
    750?: string;
    800?: string;
    850?: string;
    900?: string;
    950?: string;
    1000?: string;
    1050?: string;
    1100?: string;
    1150?: string;
    1200?: string;
    1400?: string;
    1600?: string;
    1800?: string;
    2000?: string;
    2400?: string;
    2800?: string;
    3200?: string;
    3400?: string;
    3600?: string;
    4000?: string;
    5000?: string;
    6200?: string;
    7400?: string;
    9000?: string;
    xxxxs?: string;
    xxxs?: string;
    xxs?: string;
    xs?: string;
    sm?: string;
    md?: string;
    lg?: string;
    xl?: string;
    xxl?: string;
    xxxl?: string;
    xxxxl?: string;
  };

  // APPEARANCE TOKENS
  borderWidth?: {
    0?: string;
    25?: string;
    50?: string;
    75?: string;
    100?: string;
    150?: string;
    200?: string;
    250?: string;
    300?: string;
    350?: string;
    400?: string;
    xxxxs?: string;
    xxxs?: string;
    xxs?: string;
    xs?: string;
    sm?: string;
    md?: string;
    lg?: string;
    xl?: string;
    xxl?: string;
    xxxl?: string;
    xxxxl?: string;
    hairline?: string;
  };

  radii?: {
    0?: string;
    25?: string;
    50?: string;
    75?: string;
    100?: string;
    150?: string;
    200?: string;
    250?: string;
    300?: string;
    350?: string;
    400?: string;
    500?: string;
    600?: string;
    700?: string;
    800?: string;
    900?: string;
    1000?: string;
    xxxxs?: string;
    xxxs?: string;
    xxs?: string;
    xs?: string;
    sm?: string;
    md?: string;
    lg?: string;
    xl?: string;
    xxl?: string;
    xxxl?: string;
    xxxxl?: string;
    full?: string;
  };

  // TYPOGRAPHY TOKENS
  dynamicFont?: string;
  fontFamily?: string;

  fontWeight?: {
    thin?: string;
    extraLight?: string;
    light?: string;
    normal?: string;
    medium?: string;
    semiBold?: string;
    bold?: string;
    extraBold?: string;
    black?: string;
  };

  fontSize?: {
    root?: string;
    xxs?: string;
    xs?: string;
    sm?: string;
    md?: string;
    lg?: string;
    xl?: string;
    xxl?: string;
  };

  lineHeight?: {
    xxs?: string;
    xs?: string;
    sm?: string;
    md?: string;
    lg?: string;
    xl?: string;
    xxl?: string;
  };

  // COMPONENT OVERRIDES
  components?: Components;

  // COLOR TOKENS
  color?: {
    [key: string]: {
      bold: {
        base: string;
        contrast: string;
        foreground: string;
        shade: string;
        tint: string;
      };
      subtle: {
        base: string;
        contrast: string;
        foreground: string;
        shade: string;
        tint: string;
      };
    };
  };

  // PLATFORM SPECIFIC OVERRIDES
  ios?: PlatformTheme;
  md?: PlatformTheme;
};

export type IonicConfig = IonicGlobalConfig & {
  components?: {
    IonAvatar?: IonAvatarConfig;
    IonBadge?: IonBadgeConfig;
    IonButton?: IonButtonConfig;
    IonChip?: IonChipConfig;
    IonDivider?: IonDividerConfig;
    IonNote?: IonNoteConfig;
    IonProgressBar?: IonProgressBarConfig;
    IonRouterLink?: IonRouterLinkConfig;
    IonSpinner?: IonSpinnerConfig;
    IonText?: IonTextConfig;
    IonTitle?: IonTitleConfig;
  };
};

// Dark theme interface
export type DarkTheme = BaseTheme & {
  enabled: 'system' | 'always' | 'never' | 'class';
};

// High Contrast theme interface
export type HighContrastTheme = BaseTheme & {
  enabled: 'system' | 'always' | 'never' | 'class';
};

// High Contrast Dark theme interface
export type HighContrastDarkTheme = BaseTheme & {
  enabled: 'system' | 'always' | 'never' | 'class';
};

// Light theme interface
export type LightTheme = BaseTheme;

// Default theme interface
export type DefaultTheme = BaseTheme & {
  name?: string;

  palette?: {
    light?: LightTheme;
    dark?: DarkTheme;
    highContrast?: HighContrastTheme;
    highContrastDark?: HighContrastDarkTheme;
  };

  config?: IonicConfig;
};

type Components = {
  IonAvatar?: IonAvatarRecipe;
  IonBackdrop?: IonBackdropRecipe;
  IonBadge?: IonBadgeRecipe;
  IonButton?: IonButtonRecipe;
  IonChip?: IonChipRecipe;
  IonCol?: IonColRecipe;
  IonContent?: IonContentRecipe;
  IonDivider?: IonDividerRecipe;
  IonGallery?: IonGalleryRecipe;
  IonGrid?: IonGridRecipe;
  IonItemDivider?: IonItemDividerRecipe;
  IonNote?: IonNoteRecipe;
  IonProgressBar?: IonProgressBarRecipe;
  IonRippleEffect?: IonRippleEffectRecipe;
  IonRouterLink?: IonRouterLinkRecipe;
  IonRow?: IonRowRecipe;
  IonSkeletonText?: IonSkeletonTextRecipe;
  IonSpinner?: IonSpinnerRecipe;
  IonText?: IonTextRecipe;
  IonThumbnail?: IonThumbnailRecipe;
  IonTitle?: IonTitleRecipe;

  IonCard?: any;
  IonItem?: any;

  /**
   * Parents that style the buttons inside them. When a parent migrates,
   * its recipe type replaces the entry here and keeps the `IonButton` key.
   */
  IonButtons?: {
    IonButton?: IonButtonRecipe;
  };

  IonDatetime?: {
    IonButton?: IonButtonRecipe;
  };

  IonInputPasswordToggle?: {
    IonButton?: IonButtonRecipe;
  };

  IonToolbar?: {
    // TODO(FW-6864): Replace with the toolbar recipe once IonToolbar migrates
    [key: string]: any;

    /** In any toolbar */
    IonButton?: IonButtonRecipe;

    IonButtons?: {
      IonButton?: IonButtonRecipe;
    };

    /** In a toolbar without a color */
    default?: {
      IonButton?: IonButtonRecipe;

      IonButtons?: {
        IonButton?: IonButtonRecipe;
      };
    };

    /** In a toolbar with a color */
    semantic?: {
      IonButton?: IonButtonRecipe;

      IonButtons?: {
        IonButton?: IonButtonRecipe;
      };
    };
  };

  IonTabBar?: any;
  IonModal?: any;
};

/**
 * Values a component uses inside media queries. The path builds the query:
 * `min.resolution['2dppx']` applies inside `@media (min-resolution: 2dppx)`.
 * The values set the same CSS variables as the component's own.
 *
 * A value set under a custom theme's per-mode `ios` or `md` key replaces the base
 * theme's media query values for that key, so it applies on every screen. A value
 * merged straight into the theme's tokens keeps them.
 */
export type IonMediaQuery<T> = {
  /**
   * Applies when the screen is at least the given value. When several match,
   * the last key wins, so list values from smallest to largest.
   */
  min?: {
    /** Screen density, in screen pixels per CSS pixel. */
    resolution?: { [K in IonMediaQueryResolution]?: T };
  };
};

/**
 * The screen densities a recipe can target. iPhones are 2x or 3x. Add a
 * density when a component needs it.
 */
export type IonMediaQueryResolution = '2dppx' | '3dppx';

export type IonMargin = {
  top?: string | number;
  end?: string | number;
  bottom?: string | number;
  start?: string | number;
};

export type IonPadding = {
  top?: string | number;
  end?: string | number;
  bottom?: string | number;
  start?: string | number;
};

export type NumberStringKeys = {
  // Enforce keys are strings of numbers (like 50, '50', etc.)
  [K in number as `${K}`]?: string;
};

export const HUES = ['bold', 'subtle'] as const;
export type Hue = (typeof HUES)[number];
