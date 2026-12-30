const ids: { [k: string]: number } = { main: 0 };

export const generateId = (type = "main") => {
  const id = (ids[type] ?? 0) + 1;
  ids[type] = id;
  return id.toString();
};

/**
 * Repeatable params (i.e. /:path+) are arrays, so compare their items.
 */
export const isSameParam = (a: unknown, b: unknown) =>
  Array.isArray(a) && Array.isArray(b)
    ? a.length === b.length && a.every((value, i) => value === b[i])
    : a === b;
