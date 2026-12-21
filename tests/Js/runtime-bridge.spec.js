import assert from 'assert';
import { mount } from '@vue/test-utils';
import { createStore } from 'vuex';
import RichTextEditor from '../../resources/js/components/RichTextEditor.vue';
import Alerts from '../../resources/js/components/Alerts.vue';
import RadioGroup from '../../resources/js/components/forms/inputs/RadioGroup.vue';
import { BTable, BModal, ModalPlugin } from 'bootstrap-vue';

const settle = () => new Promise(resolve => setImmediate(resolve));

describe('Vue 3 MODE 2 runtime bridge', () => {
    let wrapper;
    afterEach(() => { if (wrapper) wrapper.unmount(); });

    it('keeps parent v-model on value/input with numeric radio values', async () => {
        wrapper = mount({
            components: { RadioGroup },
            data: () => ({ selected: 1, options: [{ value: 1, label: 'One' }, { value: 2, label: 'Two' }] }),
            template: '<radio-group name="bridge-choice" v-model="selected" :options="options" />'
        });
        await wrapper.find('input[value="2"]').setChecked();
        assert.strictEqual(wrapper.vm.selected, 2);
        assert.deepStrictEqual(wrapper.findComponent(RadioGroup).emitted('input'), [[2]]);
    });

    it('opens the real portalled modal and preserves cancel/confirm events', async () => {
        wrapper = mount(BModal, {
            attachTo: document.body,
            props: { id: 'bridge-modal', title: 'Bridge dialog' },
            global: { plugins: [ModalPlugin], stubs: { transition: false } },
            slots: { default: '<input aria-label="Modal field">' }
        });
        const waitFor = async predicate => {
            for (let attempt = 0; attempt < 30; attempt++) {
                if (predicate()) return;
                await new Promise(resolve => setTimeout(resolve, 20));
            }
            assert.fail('Modal lifecycle did not settle');
        };
        wrapper.vm.show();
        await waitFor(() => wrapper.emitted('shown'));
        assert.ok(document.querySelector('#bridge-modal input'));
        document.querySelector('#bridge-modal .modal-footer .btn-secondary').click();
        await waitFor(() => wrapper.emitted('hidden'));
        assert.strictEqual(wrapper.emitted('cancel').length, 1);
        wrapper.vm.show();
        await waitFor(() => wrapper.emitted('shown').length === 2);
        document.querySelector('#bridge-modal .modal-footer .btn-primary').click();
        await waitFor(() => wrapper.emitted('hidden').length === 2);
        assert.strictEqual(wrapper.emitted('ok').length, 1);
    });

    it('renders both alert collections and clears the matching message', async () => {
        const store = createStore({ modules: { messages: {
            namespaced: true,
            state: () => ({ info: ['Information'], errors: ['Problem'] }),
            mutations: {
                removeInfo: (state, index) => state.info.splice(index, 1),
                removeError: (state, index) => state.errors.splice(index, 1)
            }
        } } });
        wrapper = mount(Alerts, { global: { plugins: [store] } });
        assert.ok(wrapper.text().includes('Information'));
        assert.ok(wrapper.text().includes('Problem'));
        await wrapper.find('.alert-danger a').trigger('click');
        assert.deepStrictEqual(store.state.messages.errors, []);
        assert.deepStrictEqual(store.state.messages.info, ['Information']);
    });

    it('keeps real BootstrapVue table provider, .sync sorting/busy state, paging and refresh', async () => {
        const requests = [];
        const replies = [];
        wrapper = mount({
            components: { BTable },
            data: () => ({ sortBy: 'name', sortDesc: false, busy: false, page: 1 }),
            methods: { provider(context, callback) { requests.push(context); replies.push(callback); } },
            template: '<b-table ref="table" :items="provider" :fields="[{key: \'name\', sortable: true}]" :sort-by.sync="sortBy" :sort-desc.sync="sortDesc" :busy.sync="busy" :current-page="page" :per-page="1" />'
        });
        await settle();
        assert.strictEqual(requests.length, 1);
        assert.strictEqual(wrapper.vm.busy, true);
        replies.shift()([{ name: 'First' }]);
        await settle();
        assert.strictEqual(wrapper.vm.busy, false);
        assert.ok(wrapper.text().includes('First'));
        await wrapper.find('th').trigger('click');
        await settle();
        assert.strictEqual(wrapper.vm.sortDesc, true);
        assert.strictEqual(requests.at(-1).sortDesc, true);
        replies.shift()([{ name: 'Sorted' }]);
        await settle();
        wrapper.vm.page = 2;
        await settle();
        assert.strictEqual(requests.at(-1).currentPage, 2);
        replies.shift()([{ name: 'Second' }]);
        await settle();
        const previous = requests.length;
        wrapper.vm.$refs.table.refresh();
        await settle();
        assert.strictEqual(requests.length, previous + 1);
        replies.shift()([{ name: 'Refreshed' }]);
        await settle();
        assert.ok(wrapper.text().includes('Refreshed'));
    });

    function fakeEditor() {
        const handlers = {};
        const instance = {
            data: '', destroyed: false,
            model: { document: { on: (name, fn) => { handlers[name] = fn; } } },
            editing: { view: { document: { on: (name, fn) => { handlers[name] = fn; } } } },
            getData() { return this.data; },
            setData(data) { this.data = data; },
            destroy() { this.destroyed = true; return Promise.resolve(); }
        };
        class Editor {
            static create(element, config) { instance.data = config.initialData || ''; return Promise.resolve(instance); }
        }
        return { Editor, instance, handlers };
    }

    it('runs the Vue 3 CKEditor adapter with initial data, edits, focus/blur and teardown', async () => {
        const { Editor, instance, handlers } = fakeEditor();
        wrapper = mount(RichTextEditor.components.ckeditor, { props: { editor: Editor, modelValue: '<p>Initial</p>' } });
        await settle();
        assert.strictEqual(instance.data, '<p>Initial</p>');
        assert.strictEqual(wrapper.emitted('ready')[0][0], instance);
        await wrapper.setProps({ modelValue: '<p>External</p>' });
        assert.strictEqual(instance.data, '<p>External</p>');
        instance.data = '<p>Edited</p>';
        const event = { name: 'change:data' };
        handlers['change:data'](event);
        assert.deepStrictEqual(wrapper.emitted('input')[0], ['<p>Edited</p>', event, instance]);
        assert.strictEqual(wrapper.emitted('change'), undefined);
        handlers.focus(event);
        handlers.blur(event);
        assert.deepStrictEqual(wrapper.emitted('focus')[0], [event, instance]);
        assert.deepStrictEqual(wrapper.emitted('blur')[0], [event, instance]);
        wrapper.unmount();
        wrapper = null;
        assert.strictEqual(instance.destroyed, true);
    });

    it('preserves RichTextEditor ready-prefill and its HTML-only input payload', async () => {
        const { Editor, instance, handlers } = fakeEditor();
        wrapper = mount(RichTextEditor, {
            props: { value: '<p>Existing message</p>' }, data: () => ({ editor: Editor })
        });
        await settle();
        assert.strictEqual(instance.data, '<p>Existing message</p>');
        instance.data = '<p>New message</p>';
        handlers['change:data']({ name: 'change:data' });
        assert.deepStrictEqual(wrapper.emitted('input'), [['<p>New message</p>']]);
        assert.strictEqual(wrapper.emitted('change'), undefined);
    });
});
