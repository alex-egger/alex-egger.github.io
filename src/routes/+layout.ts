// Every page is built ahead of time to HTML and CSS, and is whole without its script: hydration
// only adds movement, and on the home page a terminal to drive.
export const prerender = true;
export const ssr = true;
export const trailingSlash = 'always';
