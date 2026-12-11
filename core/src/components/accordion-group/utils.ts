/**
 * Returns `true` when the heading level is a whole number from 1 to 6.
 * Removing the `heading-level` attribute or binding `null` sets the level
 * to `null`, and a non-numeric attribute value parses to `NaN`. A heading
 * without a valid `aria-level` is exposed as a level 2 heading, so only
 * valid levels expose accordion headers as headings.
 */
export const isValidHeadingLevel = (headingLevel: number | null | undefined): headingLevel is number => {
  return headingLevel != null && Number.isInteger(headingLevel) && headingLevel >= 1 && headingLevel <= 6;
};
