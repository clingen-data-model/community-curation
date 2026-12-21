// Run after a development/production build in a disposable workspace.
// This is a jsdom bundle/DOM-ownership smoke, not authenticated browser acceptance.
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { JSDOM, ResourceLoader, VirtualConsole } = require('jsdom');

const loaded = [];
class Assets extends ResourceLoader {
    fetch(url) {
        const pathname = new URL(url).pathname;
        const file = path.resolve('public', '.' + pathname);
        assert.ok(file.startsWith(path.resolve('public') + path.sep));
        loaded.push(pathname);
        return Promise.resolve(fs.readFileSync(file));
    }
}
const errors = [];
const warnings = new Set();
const virtualConsole = new VirtualConsole();
virtualConsole.on('jsdomError', error => errors.push(error.message));
virtualConsole.on('error', message => errors.push(String(message)));
virtualConsole.on('warn', message => { warnings.add(String(message)); console.warn(message); });

const dom = new JSDOM(`<!doctype html><meta name="csrf-token" content="test">
<div id="app" data-loading-root class="existing-class">
    <app-icon name="arrow-clockwise"></app-icon>
    <validation-error :errors="['Lazy chunk works']"></validation-error>
    <form class="sirs-survey">
        <input name="retained" value="Saved answer">
        <input id="branch" type="checkbox" name="branch" value="1" data-skipTarget="detail">
        <div id="detail"><input name="detail" value=""></div>
        <input name="date" class="sm_datepicker" value="01/15/2024">
        <input name="time" class="timepicker" value="10:00am">
    </form>
</div>
<script>window.originalSurveyInput = document.querySelector('[name=retained]');</script>
<script src="/js/app.js"></script>
<script>
// Match the Blade ordering: SIRS initializes after app.js, at jQuery ready.
$(document).ready(function () {
    $.fx.off = true;
    $('[data-skipTarget]').skipTrigger();
    $('.sm_datepicker').datepicker({ format: 'mm/dd/yyyy' });
    $('.timepicker').timepicker({ minTime: '5:00am', maxTime: '7:00pm' });
    $('[name=retained]').on('change', function () { window.surveyChanges = (window.surveyChanges || 0) + 1; });
    window.surveyReady = true;
});
</script>`, {
    url: 'http://localhost/', resources: new Assets(), runScripts: 'dangerously', virtualConsole,
    beforeParse(window) {
        window.XMLHttpRequest = class {
            open(method, url) { this.url = url; }
            setRequestHeader() {}
            getAllResponseHeaders() { return 'content-type: application/json'; }
            send() {
                setTimeout(() => {
                    this.status = 200; this.statusText = 'OK'; this.readyState = 4;
                    this.responseText = JSON.stringify({ data: this.url.includes('/users/current') ? { id: 1, permissions: [], roles: [] } : [] });
                    if (this.onreadystatechange) this.onreadystatechange();
                }, 0);
            }
            abort() {}
        };
    }
});

async function waitFor(predicate) {
    for (let attempt = 0; attempt < 200; attempt++) {
        if (predicate()) return;
        await new Promise(resolve => setTimeout(resolve, 50));
    }
    throw new Error('Bundle smoke timed out: ' + errors.join('; '));
}

(async () => {
    try {
        const window = dom.window;
        await waitFor(() => window.surveyReady && window.document.querySelector('.validation-error'));
        const Vue = window.Vue;
        const root = window.document.getElementById('app');
        const app = root.__vue_app__;
        const store = app.config.globalProperties.$store;
        assert.strictEqual(Vue.version, require('../../package.json').devDependencies.vue);
        assert.strictEqual(typeof Vue.compile, 'function');
        await waitFor(() => store.state.user.isLoaded() && store.state.requestCount === 0);
        assert.strictEqual(store.state.user.id, 1);
        assert.strictEqual(window.document.querySelector('.validation-error').textContent.trim(), 'Lazy chunk works');
        assert.strictEqual(window.document.querySelector('svg[data-icon="arrow-clockwise"]').getAttribute('aria-hidden'), 'true');
        const source = fs.readFileSync('resources/js/register_components.js', 'utf8');
        const names = Array.from(source.matchAll(/app\.component\('([^']+)'/g), match => match[1]);
        assert.strictEqual(names.length, 44);
        await Promise.all(names.map(name => app.component(name).__asyncLoader()));

        const $ = window.jQuery;
        const input = window.document.querySelector('[name=retained]');
        // Vue replaces initial innerHTML before ready handlers bind, just as the old mount did.
        assert.notStrictEqual(input, window.originalSurveyInput);
        assert.strictEqual(input.value, 'Saved answer');
        assert.ok($('[name=date]').data('datepicker'));
        assert.ok($('[name=time]').hasClass('ui-timepicker-input'));
        assert.strictEqual($('#detail').css('display'), 'none');
        $('#branch').prop('checked', true).trigger('change');
        assert.notStrictEqual($('#detail').css('display'), 'none');
        $('[name=detail]').val('Branch answer');
        $(input).val('Edited answer').trigger('change');
        store.commit('addRequest');
        await Vue.nextTick();
        assert.ok(root.classList.contains('loading'));
        store.commit('removeRequest');
        await Vue.nextTick();
        assert.ok(!root.classList.contains('loading'));
        assert.ok(root.classList.contains('existing-class'));
        assert.strictEqual(window.document.querySelector('[name=retained]'), input);
        $(input).trigger('change');
        assert.strictEqual(window.surveyChanges, 2);
        const serialized = new URLSearchParams($('form').serialize());
        assert.strictEqual(serialized.get('retained'), 'Edited answer');
        assert.strictEqual(serialized.get('detail'), 'Branch answer');
        assert.strictEqual(serialized.get('date'), '01/15/2024');
        assert.strictEqual(serialized.get('time'), '10:00am');

        const manifest = JSON.parse(fs.readFileSync('public/mix-manifest.json'));
        for (const [key, value] of Object.entries(manifest)) {
            for (const file of [key, value.split('?')[0]]) assert.ok(fs.existsSync(path.join('public', file)), file);
        }
        let maps = 0;
        for (const key of Object.keys(manifest)) {
            const file = path.join('public', key);
            const text = fs.readFileSync(file, 'utf8');
            // Bundled dependencies can retain their own upstream map comments.
            // The final directive is webpack's emitted bundle map.
            const directives = Array.from(text.matchAll(/^[ \t]*(?:\/\/[#@]|\/\*[#@])\s*sourceMappingURL=([^\s*]+)/gm));
            for (const match of directives.slice(-1)) {
                const url = match[1];
                const mapText = url.startsWith('data:') ? Buffer.from(url.split(',')[1], 'base64').toString() : fs.readFileSync(path.resolve(path.dirname(file), url), 'utf8');
                const map = JSON.parse(mapText);
                assert.strictEqual(map.version, 3);
                assert.ok(Array.isArray(map.sources));
                maps++;
            }
        }
        assert.ok(maps > 0);
        assert.deepStrictEqual(errors, []);
        console.log(JSON.stringify({ vue: Vue.version, asyncComponents: names.length, lazyChunks: loaded.filter(p => p.includes('/js/modules/')).length, manifestEntries: Object.keys(manifest).length, maps, compilerRoot: true, currentUser: true, loadingClass: true, surveyFixture: true, warnings: warnings.size }));
    } catch (error) {
        console.error(error);
        process.exitCode = 1;
    } finally {
        dom.window.close();
    }
})();
