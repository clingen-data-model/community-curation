require('jsdom-global')('', { url: 'http://localhost/' });
for (const name of ['Element', 'SVGElement', 'HTMLElement', 'Node', 'Event', 'KeyboardEvent', 'MouseEvent', 'MutationObserver']) global[name] = window[name];
window.requestAnimationFrame = global.requestAnimationFrame = fn => setTimeout(fn, 0);
window.cancelAnimationFrame = global.cancelAnimationFrame = clearTimeout;
window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
global.ResizeObserver = window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
