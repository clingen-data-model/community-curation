import assert from 'assert';
import fs from 'fs';
import path from 'path';
import { mount } from '@vue/test-utils';

// Model only the unchanged escaped Collection JSON interpolation. A separate Phase 17
// probe also renders this section with Laravel's actual Blade compiler (see the report).
function contentSection(activities) {
    const source = fs.readFileSync(path.resolve('resources/views/curation_activities/index.blade.php'), 'utf8');
    const section = source.match(/@section\('content'\)([\s\S]*?)@endsection/);
    assert.ok(section, 'The actual Blade content section must be identifiable');
    assert.ok(section[1].includes(':initial-activities="{{$curationActivities}}"'));
    const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
    const json = JSON.stringify(activities).replace(/[&<>"']/g, character => entities[character]);
    return section[1].replace('{{$curationActivities}}', json);
}

describe('native curation activities Blade card boundary', () => {
    let wrapper, host;
    afterEach(() => {
        if (wrapper) wrapper.unmount();
        if (host) host.remove();
        wrapper = host = null;
    });

    const cases = [
        { label: 'empty activities', activities: [] },
        { label: 'typed data and escaped special characters', activities: [
            { id: 7, name: 'A & "B" <C> \'D\' — Café', enabled: true, extra: null },
            { id: 8, name: 'Gene curation', nested: { count: 2 } }
        ] }
    ];

    for (const { label, activities } of cases) {
        it(`compiles the native shell and passes ${label} through the DOM root`, () => {
            host = document.createElement('div');
            // Parse HTML first, like Blade output in the browser, then let Vue compile the DOM.
            host.innerHTML = contentSection(activities);
            document.body.appendChild(host);
            const template = host.innerHTML;
            host.innerHTML = '';
            let received;
            // No CardPlugin or BCard registration. The list implementation is out of scope.
            const CurationActivityList = {
                props: { initialActivities: { type: Array, required: true } },
                mounted() { received = this.initialActivities; },
                template: '<div data-test="activity-list" />'
            };
            // Test Utils owns mounting so earlier shallow-mount tests cannot stub this root.
            wrapper = mount({ template }, { attachTo: host, global: { components: { CurationActivityList } } });

            const card = host.querySelector('.card');
            assert.ok(card);
            assert.strictEqual(card.tagName, 'DIV');
            const body = card.firstElementChild;
            assert.strictEqual(body.className, 'card-body');
            assert.strictEqual(body.tagName, 'DIV');
            const title = body.firstElementChild;
            assert.strictEqual(title.tagName, 'H4');
            assert.strictEqual(title.className, 'card-title');
            assert.strictEqual(title.textContent, 'Curation Activities');
            assert.strictEqual(title.nextElementSibling.getAttribute('data-test'), 'activity-list');
            assert.strictEqual(card.getAttribute('role'), null);
            assert.strictEqual(body.getAttribute('role'), null);
            assert.strictEqual(title.getAttribute('aria-hidden'), null);
            assert.deepStrictEqual(received, activities);
            assert.strictEqual(host.querySelector('b-card'), null);
        });
    }
});
