// Cover activation navigates immediately; dragging is handled by the carousel.
export function openNote(href, event, browser = window) {
  if (!href) return;
  if (event?.ctrlKey || event?.metaKey || event?.shiftKey || event?.button === 1) {
    browser.open(href, '_blank', 'noopener');
  } else {
    browser.location.assign(href);
  }
}
