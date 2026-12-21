import assert from 'assert';
import { mount } from '@vue/test-utils';
import store from '../../resources/js/store';
import GlobalProgress from '../../resources/js/components/GlobalProgress.vue';

describe('native global request progress', () => {
    let wrapper;
    let previousCount;
    let warnings;

    beforeEach(() => {
        previousCount = store.state.requestCount;
        store.replaceState({ ...store.state, requestCount: 0 });
        warnings = [];
        // No BootstrapVue plugins/components or progress stubs: unresolved controls must fail.
        wrapper = mount(GlobalProgress, { global: {
            plugins: [store],
            config: { warnHandler: (message, instance, trace) => {
                warnings.push(message + trace);
                console.warn(message + trace);
            } }
        } });
    });

    afterEach(() => {
        wrapper.unmount();
        store.replaceState({ ...store.state, requestCount: previousCount });
        // Test Utils itself can emit a render-function compat warning when run alone.
        // Reject unresolved controls/progress warnings without hiding unrelated warnings.
        assert.deepStrictEqual(warnings.filter(message => /Failed to resolve component|BProgress|b-progress/i.test(message)), []);
    });

    it('hides the indicator when no requests are outstanding', () => {
        assert.strictEqual(wrapper.find('[role="progressbar"]').isVisible(), false);
        assert.strictEqual(wrapper.find('.progress').element.style.display, 'none');
    });

    it('shows a labeled indeterminate native bar with the existing Bootstrap 4 appearance', async () => {
        store.commit('addRequest');
        await wrapper.vm.$nextTick();
        const bar = wrapper.find('[role="progressbar"]');
        assert.strictEqual(bar.element.tagName, 'DIV');
        assert.strictEqual(bar.isVisible(), true);
        assert.strictEqual(bar.attributes('aria-label'), 'Loading');
        assert.strictEqual(bar.attributes('aria-valuemin'), '0');
        assert.strictEqual(bar.attributes('aria-valuemax'), '100');
        assert.strictEqual(bar.attributes('aria-valuenow'), undefined);
        assert.strictEqual(bar.text(), '');
        assert.ok(bar.classes().includes('progress-bar-striped'));
        assert.ok(bar.classes().includes('progress-bar-animated'));
        assert.strictEqual(bar.element.style.width, '100%');
        const style = wrapper.find('.progress').element.style;
        assert.strictEqual(style.position, 'fixed');
        for (const edge of ['top', 'left', 'right']) assert.strictEqual(style[edge], '0px');
        assert.strictEqual(style.height, '10px');
        assert.strictEqual(style.zIndex, '2000');
        assert.strictEqual(style.borderRadius, '0');
    });

    it('stays visible until the last overlapping request finishes and can reopen', async () => {
        const bar = wrapper.find('[role="progressbar"]');
        store.commit('addRequest');
        store.commit('addRequest');
        await wrapper.vm.$nextTick();
        assert.strictEqual(bar.isVisible(), true);
        store.commit('removeRequest');
        await wrapper.vm.$nextTick();
        assert.strictEqual(store.state.requestCount, 1);
        assert.strictEqual(bar.isVisible(), true);
        store.commit('removeRequest');
        await wrapper.vm.$nextTick();
        assert.strictEqual(bar.isVisible(), false);
        store.commit('addRequest');
        await wrapper.vm.$nextTick();
        assert.strictEqual(bar.isVisible(), true);
        assert.strictEqual(wrapper.find('[role="progressbar"]').element, bar.element);
    });
});
