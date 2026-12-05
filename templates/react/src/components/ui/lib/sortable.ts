// The order of the items of a list, or of the columns of a board, as moves
// change it: an item goes to another place in its column, or to the column
// beside. A list is a board of one column. Here are the place of an item,
// the move a key asks, the place it leads to and the board after it. Pure:
// no DOM, no React.

/** A column of a board, or a whole list: the ids of its items, in order. */
export interface SortColumn {
  readonly id: string;
  readonly items: ReadonlyArray<string>;
}

/** Where an item is: its column and its place in it, from 0. */
export interface SortPlace {
  readonly column: string;
  readonly index: number;
}

/** What a key moves a lifted item by: a place up or down, to the column beside, to an end of its column. */
export type SortMove = "up" | "down" | "left" | "right" | "first" | "last";

/** Where an item is, or null when no column holds it. */
export function placeOf(columns: ReadonlyArray<SortColumn>, item: string): SortPlace | null {
  for (const column of columns) {
    const index = column.items.indexOf(item);
    if (index >= 0) return { column: column.id, index };
  }
  return null;
}

/**
 * The board after an item went to a place: `index` counts in the column as
 * it is without the item, and is kept within it. The same board comes back
 * when nothing moves.
 */
export function moveItem(columns: ReadonlyArray<SortColumn>, item: string, to: SortPlace): ReadonlyArray<SortColumn> {
  const from = placeOf(columns, item);
  const target = columns.find((column) => column.id === to.column);
  if (from === null || target === undefined) return columns;
  const rest = target.items.filter((other) => other !== item);
  const index = Math.min(rest.length, Math.max(0, to.index));
  if (from.column === to.column && from.index === index) return columns;
  return columns.map((column) => {
    if (column.id === to.column) return { ...column, items: [...rest.slice(0, index), item, ...rest.slice(index)] };
    return column.id === from.column ? { ...column, items: column.items.filter((other) => other !== item) } : column;
  });
}

/** The move a key asks of a lifted item: the arrows, Home and End. */
export function sortMoveOf(key: string): SortMove | undefined {
  switch (key) {
    case "ArrowUp":
      return "up";
    case "ArrowDown":
      return "down";
    case "ArrowLeft":
      return "left";
    case "ArrowRight":
      return "right";
    case "Home":
      return "first";
    case "End":
      return "last";
    default:
      return undefined;
  }
}

/**
 * The place a move leads an item to: it stops at the ends of its column, and
 * in the column beside it takes the same place, or the last when that column
 * is shorter. With no column on that side, it stays.
 */
export function placeAfter(columns: ReadonlyArray<SortColumn>, place: SortPlace, move: SortMove): SortPlace {
  const at = columns.findIndex((column) => column.id === place.column);
  const column = columns[at];
  if (column === undefined) return place;
  const last = Math.max(0, column.items.length - 1);
  if (move === "up") return { column: place.column, index: Math.max(0, place.index - 1) };
  if (move === "down") return { column: place.column, index: Math.min(last, place.index + 1) };
  if (move === "first") return { column: place.column, index: 0 };
  if (move === "last") return { column: place.column, index: last };
  const beside = columns[move === "left" ? at - 1 : at + 1];
  return beside === undefined ? place : { column: beside.id, index: Math.min(beside.items.length, place.index) };
}

/** The items in the order of their ids; an id with no item is left out. */
export function inOrder<T>(items: ReadonlyArray<T>, order: ReadonlyArray<string>, idOf: (item: T) => string): T[] {
  const byId = new Map(items.map((item) => [idOf(item), item]));
  return order.flatMap((id) => {
    const item = byId.get(id);
    return item === undefined ? [] : [item];
  });
}
