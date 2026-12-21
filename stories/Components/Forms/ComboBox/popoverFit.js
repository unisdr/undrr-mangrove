/**
 * Fits the ComboBox suggestion list inside a clipping ancestor, such as a
 * modal <dialog> that scrolls on its own (#1614).
 *
 * React Aria's own boundaryElement cannot do this in 1.23.0: when the list is
 * portalled into a positioned ancestor, such as a top-layer <dialog>, it mixes
 * viewport and container coordinates and shifts the list sideways. So the
 * side and height are chosen here and passed to Popover as placement and
 * maxHeight.
 */

/**
 * Finds the nearest element that clips the popover container, such as a
 * modal `<dialog>` or a Drawer body with `overflow: auto`. The suggestion
 * list is fitted to it instead of the viewport.
 *
 * @param {Element} [container] Host element for the suggestion list portal
 * @returns {Element | undefined} The clipping ancestor, or undefined for the body
 */
export function getPopoverBoundary(container) {
  if (typeof window === 'undefined') return undefined;
  const { body, documentElement } = container?.ownerDocument || {};
  for (
    let node = container;
    node && node !== body && node !== documentElement;
    node = node.parentElement
  ) {
    const { overflowX, overflowY } = window.getComputedStyle(node);
    if (/auto|scroll|hidden|clip/.test(`${overflowX} ${overflowY}`)) {
      return node;
    }
  }
  return undefined;
}

// React Aria's defaults: the gap between the list and the boundary edge, and
// between the list and the field.
const BOUNDARY_PADDING = 12;
export const POPOVER_OFFSET = 8;

/**
 * Chooses a side and height for the suggestion list so it stays inside the
 * clipping ancestor of its portal container.
 *
 * @param {Element} [container] Host element for the suggestion list portal
 * @param {Element} [field] Element the list is anchored to
 * @param {Element} [popover] Rendered list, used for its natural height
 * @returns {{placement: string, maxHeight: number, extendsBoundary?: boolean} | null}
 *   Null when nothing clips the list, or when neither side has room and the
 *   list is positioned outside the clipping ancestor. `extendsBoundary` means
 *   the list extends the ancestor's scroll area, above or below the field,
 *   and `maxHeight` must override React Aria's viewport cap.
 */
export function getPopoverFit(container, field, popover) {
  const boundary = getPopoverBoundary(container);
  if (!boundary || !field || !popover) return null;
  const view = boundary.ownerDocument.defaultView;
  const rect = boundary.getBoundingClientRect();
  const top = Math.max(rect.top + boundary.clientTop, 0);
  const bottom = Math.min(
    rect.top + boundary.clientTop + boundary.clientHeight,
    view.innerHeight
  );
  const anchor = field.getBoundingClientRect();
  const gap = BOUNDARY_PADDING + POPOVER_OFFSET;
  const below = Math.floor(bottom - anchor.bottom - gap);
  const above = Math.floor(anchor.top - top - gap);
  const { borderTopWidth, borderBottomWidth } = view.getComputedStyle(popover);
  const wanted =
    popover.scrollHeight +
    (parseFloat(borderTopWidth) || 0) +
    (parseFloat(borderBottomWidth) || 0);
  // Too little room for two options on either side, for example at 400%
  // zoom: let the list extend the boundary's scroll area instead.
  const option = popover.querySelector('[role="option"]');
  const minimum = Math.min(wanted, 2 * (option?.offsetHeight || 0));
  if (Math.max(above, below) < minimum) {
    // Positioned against something outside the boundary, the list is not
    // clipped by it, and React Aria fits it to the viewport as before.
    const parent = getPositionedParent(popover);
    if (!parent || !boundary.contains(parent)) return null;
    // Positioned inside the boundary, the list can only be seen where the
    // boundary can scroll to. Above the field that is the content above it,
    // which runs out at the top of a Drawer body or a dialog that is not
    // scrolled. Below, the list extends the scroll area.
    const reachable = Math.floor(
      anchor.top - (rect.top + boundary.clientTop) + boundary.scrollTop - gap
    );
    // React Aria caps the list at the viewport space beside the field when
    // it opens, which can be less than one option. Instead, keep the list
    // short enough that the field and the list fit in the box together, so
    // the field stays in view while the arrow keys move through the list,
    // but always tall enough for one option.
    const { paddingTop, paddingBottom } = view.getComputedStyle(popover);
    const oneOption = Math.ceil(
      (option?.offsetHeight || 0) +
        wanted -
        popover.scrollHeight +
        (parseFloat(paddingTop) || 0) +
        (parseFloat(paddingBottom) || 0)
    );
    const beside = Math.max(
      Math.floor(boundary.clientHeight - anchor.height - POPOVER_OFFSET),
      oneOption
    );
    if (reachable >= minimum) {
      return {
        placement: 'top start',
        maxHeight: Math.min(reachable, beside),
        extendsBoundary: true,
      };
    }
    return {
      placement: 'bottom start',
      maxHeight: beside,
      extendsBoundary: true,
    };
  }
  if (wanted <= below || below >= above) {
    return { placement: 'bottom start', maxHeight: Math.max(below, 0) };
  }
  return { placement: 'top start', maxHeight: Math.max(above, 0) };
}

/**
 * Tells whether scrolling `target` carries the open list along with the
 * field, so the list stays where it belongs and does not need to close.
 *
 * That is true when the list's containing block holds the field and `target`
 * holds the containing block, such as a modal `<dialog>` that hosts the list
 * through `popoverContainer`. It is false for the page itself, for a scrolling
 * box whose list is positioned against something outside it, and for a list
 * positioned against something that does not hold the field.
 *
 * @param {EventTarget} target Element that scrolled
 * @param {Element} [field] Element the list is anchored to
 * @param {HTMLElement} [popover] Open list
 * @returns {boolean} True when the list moves with the field
 */
export function scrollCarriesPopover(target, field, popover) {
  const anchor = getPositionedParent(popover);
  return Boolean(
    anchor &&
    field &&
    target?.nodeType === 1 &&
    !popover.contains(target) &&
    anchor.contains(field) &&
    target.contains(anchor)
  );
}

/**
 * Finds the element the open list is positioned against, its containing
 * block.
 *
 * @param {HTMLElement} [popover] Open list
 * @returns {Element | null} The positioned ancestor, or null for the viewport
 */
function getPositionedParent(popover) {
  const parent = popover?.offsetParent;
  if (!parent) return null;
  // offsetParent falls back to <body>, or to a table cell, when nothing
  // positions the list. The list is then positioned against the viewport or
  // a box further out, and does not scroll with them.
  if (!parent.matches('body, table, td, th')) return parent;
  const { position } =
    parent.ownerDocument.defaultView.getComputedStyle(parent);
  return position && position !== 'static' ? parent : null;
}

/**
 * Scrolls the list, and only the list, so its focused option is in view.
 *
 * React Aria scrolls the focused option into view one frame after the list
 * opens. A refit can then move or shorten the list, which leaves that option
 * scrolled out of sight.
 *
 * @param {HTMLElement} [popover] Open list
 */
export function keepFocusedOptionInView(popover) {
  const option = popover?.querySelector('[role="option"][data-focused]');
  if (!option) return;
  const top = popover.getBoundingClientRect().top + popover.clientTop;
  const bottom = top + popover.clientHeight;
  const box = option.getBoundingClientRect();
  if (box.top < top) popover.scrollTop -= top - box.top;
  else if (box.bottom > bottom) popover.scrollTop += box.bottom - bottom;
}

/**
 * Turns a logical placement, such as `bottom start`, into a physical one for
 * the field's own writing direction.
 *
 * React Aria reads the direction from its locale, not from the page. A page
 * can be `dir="rtl"` while React Aria's locale is still English, for example
 * without an I18nProvider. Then `start` means left and the list opens from the
 * wrong edge of the field.
 *
 * @param {string} placement Logical placement, such as `bottom start`
 * @param {string} direction The field's computed `direction`, `ltr` or `rtl`
 * @returns {string} Physical placement, such as `bottom right`
 */
export function getPhysicalPlacement(placement, direction) {
  const rtl = direction === 'rtl';
  return placement
    .replace('start', rtl ? 'right' : 'left')
    .replace('end', rtl ? 'left' : 'right');
}
