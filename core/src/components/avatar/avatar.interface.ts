import type { IonPadding } from '../../themes/themes.interfaces';

export type IonAvatarRecipe = {
  /** Background of the avatar behind its initials, icon or image. Not drawn behind skeleton text. */
  background?: string;

  /** Color of the initials and icon. */
  color?: string;

  font?: {
    /** Font family of the initials. */
    family?: string;
  };

  /** Applies when the `shape` property is set to the key's value. */
  shape?: {
    [K in IonAvatarShape]?: {
      border?: {
        /** Corner radius of the avatar and its slotted image or skeleton text. */
        radius?: string;
      };
    };
  };

  /** Applies when the `size` property is set to the key's value. */
  size?: {
    [K in IonAvatarSize]?: IonAvatarSizeDefinition;
  };

  state?: {
    /** Applies when the `disabled` property is `true`. */
    disabled?: {
      /** Layer drawn over the avatar's content. */
      overlay?: {
        /** Background of the layer, usually translucent so the content shows through. */
        background?: string;
      };
    };
  };
};

type IonAvatarSizeDefinition = {
  /** Height of the avatar. */
  height?: string;

  /** Targets the slotted `ion-icon`. */
  icon?: {
    font?: {
      /** Size of the icon. */
      size?: string;
    };
  };

  /** Applies when the avatar shows initials instead of an image, icon or skeleton text. */
  initials?: {
    font?: {
      /** Font size of the initials. */
      size?: string;

      /** Font weight of the initials. */
      weight?: string | number;
    };

    /** Letter spacing of the initials. */
    letterSpacing?: string | number;

    line?: {
      /** Line height of the initials. */
      height?: string | number;
    };

    /** Space between the edges of the avatar and its initials. */
    padding?: IonPadding;
  };

  /** Width of the avatar. */
  width?: string;
};

export type IonAvatarConfig = {
  /** Shape of the avatar when the `shape` property is not set. */
  shape?: IonAvatarShape;

  /** Size of the avatar when the `size` property is not set. */
  size?: IonAvatarSize;
};

export const ION_AVATAR_SHAPES = ['round', 'soft', 'rectangular'] as const;
export type IonAvatarShape = (typeof ION_AVATAR_SHAPES)[number];
export const ION_AVATAR_SIZES = ['xxsmall', 'xsmall', 'small', 'medium', 'large', 'xlarge'] as const;
export type IonAvatarSize = (typeof ION_AVATAR_SIZES)[number];
