import type { BreakpointMap, ScreenBreakpoint } from '@utils/breakpoints';

import type { IonPadding } from '../../themes/themes.interfaces';

export type IonColRecipe = {
  breakpoint?: {
    [K in ScreenBreakpoint]?: {
      padding?: IonPadding;
    };
  };
};

export type IonColBreakpointValues = BreakpointMap<string | number | null>;

export type IonColValue = string | number | IonColBreakpointValues;

export const ION_COL_PROPERTIES = ['size', 'order', 'offset'] as const;
export type IonColProperty = (typeof ION_COL_PROPERTIES)[number];

// TODO(FW-7557): Remove this in v11, collapse IonColResolvableProperty back
// to IonColProperty and drop the push and pull keys from IonColStyle.
export type IonColDeprecatedProperty = 'push' | 'pull';
export type IonColResolvableProperty = IonColProperty | IonColDeprecatedProperty;

export type IonColStyle = {
  '--internal-col-margin'?: string;
  '--internal-col-pull'?: string;
  '--internal-col-push'?: string;
  '--internal-col-span'?: string;
  order?: string;
};
