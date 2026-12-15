// The public address of the site, which the server writes into the page from PUBLIC_URL.
// Shared links and cards always use this, even when you play on localhost.
export const SITE = new URL(document.querySelector('link[rel=canonical]').href);
