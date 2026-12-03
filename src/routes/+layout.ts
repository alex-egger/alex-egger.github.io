// Every page is built ahead of time to HTML and CSS. The one script is static/js/motion.js,
// and every page is whole without it: it only animates what is already there.
export const prerender = true;
export const ssr = true;
export const csr = false;
export const trailingSlash = 'always';
