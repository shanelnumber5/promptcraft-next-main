// Preserve bookmarked app routes while the painting becomes the public entrance.
const params = new URLSearchParams(location.search);
const view = params.get('view');
if (view && view !== 'home') {
  const destination = new URL('studio.html', location.href);
  destination.search = location.search;
  destination.hash = location.hash;
  location.replace(destination.href);
} else {
  await import('./painting.js');
}
