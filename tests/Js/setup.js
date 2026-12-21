require('jsdom-global')('', { url: 'http://localhost/' });
global.localStorage = window.localStorage;
global.sessionStorage = window.sessionStorage;
global.SVGElement = window.SVGElement;
global.Element = window.Element;
global.DOMParser = window.DOMParser;
// Real transition hooks are exercised by the modal test; jsdom has no animation clock.
window.requestAnimationFrame = global.requestAnimationFrame = callback => setTimeout(() => callback(Date.now()), 0);
window.cancelAnimationFrame = global.cancelAnimationFrame = clearTimeout;
// External Node dependencies and compiled components must share the compat runtime.
const Vue = require('@vue/compat');
const Module = require('module');
const resolveFilename = Module._resolveFilename;
const compatPath = require.resolve('@vue/compat');
Module._resolveFilename = function (request, parent, ...options) {
    return request === 'vue' ? compatPath : resolveFilename.call(this, request, parent, ...options);
};
Vue.configureCompat({ MODE: 2 });
