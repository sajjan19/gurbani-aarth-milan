/**
 * A ref for the message that replaces a form once it is sent. The button that
 * had focus is gone by then, and moving focus here is also what makes a screen
 * reader read the message out.
 */
export function focusOnMount(element: HTMLElement | null) {
  element?.focus();
}
