// Ids that tie a label or a note to what it names (`for`, `aria-labelledby`,
// `aria-describedby`, `aria-controls`): each one unique in the page.

let last = 0;

/** A new id that starts with `prefix`: `field-3`. */
export const uniqueId = (prefix: string): string => `${prefix}-${++last}`;
