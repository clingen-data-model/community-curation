import assert from 'assert';
import { mount, shallowMount, flushPromises } from '@vue/test-utils';
import { nextTick as tick } from 'vue';
import TextInput from '../../resources/js/components/ui/TextInput.vue';
import DemographicInfo from '../../resources/js/components/volunteers/partials/DemographicInfo.vue';
import VolunteerFilters from '../../resources/js/components/volunteers/VolunteerFilters.vue';
import VolunteerIndex from '../../resources/js/components/volunteers/VolunteerIndex.vue';
import AttendeesManager from '../../resources/js/components/training_sessions/AttendeesManager.vue';

// A deterministic clock for this control's setTimeout/clearTimeout contract.
function clock() {
    const original = { set: global.setTimeout, clear: global.clearTimeout };
    const jobs = new Map(); let now = 0, id = 0;
    global.setTimeout = (fn, delay = 0) => { const key = ++id; jobs.set(key, { fn, at: now + Number(delay) }); return key; };
    global.clearTimeout = key => jobs.delete(key);
    return {
        async advance(ms) {
            const end = now + ms;
            while (true) {
                const due = [...jobs].filter(([, job]) => job.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
                if (!due) break;
                now = due[1].at; jobs.delete(due[0]); due[1].fn(); await tick();
            }
            now = end; await tick();
        },
        restore() { global.setTimeout = original.set; global.clearTimeout = original.clear; }
    };
}

describe('text input compatibility contract', () => {
    let wrapper, timer, events;
    beforeEach(() => { timer = clock(); events = []; });
    afterEach(() => { if (wrapper) { wrapper.unmount(); wrapper = null; } timer.restore(); });
    function render(props = {}, attrs = {}) {
        wrapper = mount(TextInput, { props: { value: null, ...props }, attrs: {
            ...attrs, onInput: value => events.push(['input', value]), onUpdate: value => events.push(['update', value]),
            onChange: value => events.push(['change', value]), onBlur: event => events.push(['blur', event.type])
        } });
    }
    async function input(value) {
        wrapper.element.value = value;
        await wrapper.trigger('input');
    }

    it('leaves null unanswered, renders empty text, and emits string update before input without debounce', async () => {
        render(); assert.strictEqual(wrapper.element.value, ''); assert.deepStrictEqual(events, []);
        await input('0012');
        assert.deepStrictEqual(events, [['update', '0012'], ['input', '0012']]);
        assert.strictEqual(wrapper.element.value, '0012');
    });

    for (const delay of [250, 500]) it(`emits input immediately and model update only after ${delay} ms, restarting on typing`, async () => {
        render({ debounce: delay });
        await input('A'); await timer.advance(delay - 1);
        assert.deepStrictEqual(events, [['input', 'A']]);
        await input('AB'); await timer.advance(delay - 1);
        assert.deepStrictEqual(events, [['input', 'A'], ['input', 'AB']]);
        assert.strictEqual(wrapper.element.value, 'AB');
        await timer.advance(1);
        assert.deepStrictEqual(events, [['input', 'A'], ['input', 'AB'], ['update', 'AB']]);
    });

    for (const event of ['change', 'blur']) it(`flushes pending model updates on ${event} with the original event payload/order`, async () => {
        render({ debounce: 250 });
        await input('12'); await wrapper.trigger(event);
        assert.deepStrictEqual(events, [['input', '12'], ['update', '12'], [event, event === 'blur' ? 'blur' : '12']]);
        await timer.advance(1000); assert.strictEqual(events.length, 3);
    });

    it('cancels a pending debounce on prop replacement, including replacement matching the displayed text', async () => {
        render({ value: 'original', debounce: 250 });
        await input('pending'); await wrapper.setProps({ value: 'replacement' });
        assert.strictEqual(wrapper.element.value, 'replacement');
        await timer.advance(300); assert.deepStrictEqual(events, [['input', 'pending']]);
        await input('new'); await wrapper.setProps({ value: 'new' });
        await timer.advance(300); assert.deepStrictEqual(events, [['input', 'pending'], ['input', 'new']]);
        await wrapper.setProps({ value: null }); assert.strictEqual(wrapper.element.value, '');
    });

    it('cancels pending updates on unmount', async () => {
        render({ debounce: 250 }); await input('pending');
        wrapper.unmount(); wrapper = null; await timer.advance(300);
        assert.deepStrictEqual(events, [['input', 'pending']]);
    });

    it('does not duplicate model updates for unchanged text and retains empty strings', async () => {
        render({ value: '42' });
        await input('42'); assert.deepStrictEqual(events, [['input', '42']]);
        await input(''); assert.deepStrictEqual(events.slice(1), [['update', ''], ['input', '']]);
    });

    it('renders numeric props without emitting coercion and forwards native input attributes', async () => {
        render({ value: 42 }, { id: 'search', name: 'search', placeholder: 'Find', disabled: true, readonly: true,
            required: true, maxlength: '20', class: 'form-control-sm mr-1' });
        assert.strictEqual(wrapper.element.value, '42'); assert.deepStrictEqual(events, []);
        for (const attr of ['disabled', 'readOnly', 'required']) assert.strictEqual(wrapper.element[attr], true);
        assert.strictEqual(wrapper.attributes('id'), 'search'); assert.strictEqual(wrapper.attributes('name'), 'search');
        assert.strictEqual(wrapper.attributes('placeholder'), 'Find'); assert.strictEqual(wrapper.attributes('maxlength'), '20');
        assert(wrapper.classes().includes('form-control')); assert(wrapper.classes().includes('form-control-sm'));
    });

    it('ignores composing or prevented input events', async () => {
        render(); wrapper.element.value = 'composing'; wrapper.element.composing = true;
        await wrapper.trigger('input'); assert.deepStrictEqual(events, []);
        wrapper.element.composing = false;
        const event = new window.Event('input', { bubbles: true, cancelable: true }); event.preventDefault();
        wrapper.element.dispatchEvent(event); await tick(); assert.deepStrictEqual(events, []);
    });
});


describe('native text input consumers', () => {
    let wrapper, timer, originalAxios;
    beforeEach(() => { timer = clock(); originalAxios = window.axios; localStorage.clear(); });
    afterEach(() => { if (wrapper) { wrapper.unmount(); wrapper = null; } timer.restore(); window.axios = originalAxios; localStorage.clear(); });
    const user = { getPreference: () => 0, hasPermission: () => false };
    const store = { getters: { getUser: user }, commit: () => {} };
    const input = () => wrapper.findComponent(TextInput);
    async function type(value) { input().element.value = value; await input().trigger('input'); }

    it('preserves all demographic details, retained hidden strings, save and cancel/reset', async () => {
        const calls = [];
        window.axios = { put: (url, data) => { calls.push({ url, data }); return Promise.resolve({ data: {} }); } };
        wrapper = mount({ ...DemographicInfo, mounted() {} }, {
            props: { volunteer: { id: 7, hasDemographicInfo: () => true, application: {
                self_desc: { rawValue: null }, highest_ed: { rawValue: null }, race_ethnicity: { rawValue: null }
            } } },
            global: { mocks: { $store: store }, stubs: {
                BModal: { template: '<div><slot /></div>' },
                QuestionBlock: { template: '<section><slot name="question-text"/><slot name="answer-block"/></section>' }
            } }
        });
        assert.strictEqual(wrapper.vm.selfDescOther, null); assert.strictEqual(wrapper.vm.educationOther, null); assert.strictEqual(wrapper.vm.raceOther, null);
        await wrapper.setData({ selfDesc: '100', education: '100', race: [100] });
        const controls = wrapper.findAllComponents(TextInput);
        assert.strictEqual(controls.length, 3);
        assert.deepStrictEqual(controls.map(x => x.attributes('placeholder')), ['details', 'details', undefined]);
        for (const [index, control] of controls.entries()) {
            control.element.value = ['001', '02', '003'][index]; await control.trigger('input');
        }
        await wrapper.setData({ selfDesc: 2, education: '3', race: [] });
        assert.strictEqual(wrapper.findAllComponents(TextInput).length, 0);
        assert.deepStrictEqual([wrapper.vm.selfDescOther, wrapper.vm.educationOther, wrapper.vm.raceOther], ['001', '02', '003']);
        await wrapper.setData({ selfDesc: '100', education: '100', race: [100] });
        assert.deepStrictEqual(wrapper.findAllComponents(TextInput).map(x => x.element.value), ['001', '02', '003']);
        wrapper.vm.setResponded = () => {};
        wrapper.vm.submitDemographics(); await flushPromises();
        assert.deepStrictEqual(calls, [{ url: '/api/volunteers/7/demographics/', data: {
            self_desc: '100', self_desc_other: '001', highest_ed: '100', highest_ed_other: '02',
            race_ethnicity: '[100]', race_ethnicity_other_detail: '003'
        } }]);
        assert.deepStrictEqual(wrapper.emitted('updated'), [[]]);
        assert.deepStrictEqual([wrapper.vm.selfDescOther, wrapper.vm.educationOther, wrapper.vm.raceOther], [null, null, null]);
        await wrapper.setData({ selfDescOther: 'A', educationOther: 'B', raceOther: 'C' });
        wrapper.vm.cancelForm(); await tick();
        assert.deepStrictEqual(wrapper.emitted('responded'), [[]]);
        assert.deepStrictEqual([wrapper.vm.selfDescOther, wrapper.vm.educationOther, wrapper.vm.raceOther], [null, null, null]);
    });

    it('updates VolunteerFilters only after 250 ms and cancels pending text on reset', async () => {
        wrapper = shallowMount({ ...VolunteerFilters, mounted() {} }, { global: { stubs: { TextInput: false } } });
        assert.strictEqual(input().attributes('id'), 'filter-input'); assert.strictEqual(input().attributes('placeholder'), 'filter rows');
        assert(input().classes().includes('form-control-sm'));
        await type('001'); await timer.advance(249);
        assert.strictEqual(wrapper.vm.filters.searchTerm, null); assert.strictEqual(wrapper.emitted('filters-changed'), undefined);
        await timer.advance(1);
        assert.strictEqual(wrapper.vm.filters.searchTerm, '001'); assert.strictEqual(wrapper.emitted('input').length, 1);
        await type('pending'); wrapper.vm.reset(); await tick(); await timer.advance(300);
        assert.strictEqual(wrapper.vm.filters.searchTerm, null); assert.strictEqual(input().element.value, '');
    });

    it('passes VolunteerIndex search to the table after 500 ms without changing page/provider contracts', async () => {
        wrapper = shallowMount({ ...VolunteerIndex, mounted() {} }, { global: { mocks: { $store: store }, stubs: {
            TextInput: false, BTable: { props: ['filter', 'currentPage', 'items'], template: '<div />' },
            BPagination: true, BModal: true, ScreenInfo: true, AssignmentForm: true
        } } });
        await wrapper.setData({ currentPage: 3 });
        const table = wrapper.findComponent({ ref: 'volunteersTable' });
        const provider = table.props('items');
        assert.strictEqual(input().attributes('id'), 'filter-input'); assert(input().classes().includes('align-top'));
        await type('001'); await timer.advance(499);
        assert.strictEqual(table.props('filter').searchTerm, null);
        await timer.advance(1); assert.strictEqual(table.props('filter').searchTerm, '001');
        assert.strictEqual(table.props('items'), provider); assert.strictEqual(table.props('currentPage'), 3);
        // Existing sort event resets the page; typing itself does not invent a new reset.
        table.vm.$emit('sort-changed'); await tick(); assert.strictEqual(wrapper.vm.currentPage, 1);
        assert.strictEqual(JSON.parse(localStorage.getItem('volunteers-table-filters')).searchTerm, '001');
        await type('pending'); wrapper.vm.clearFilters(); await tick(); await timer.advance(600);
        assert.strictEqual(table.props('filter').searchTerm, null);
    });

    it('filters attendee first/last names after 250 ms while retaining active-volunteer rules', async () => {
        wrapper = shallowMount({ ...AttendeesManager, mounted() {} }, { props: {
            trainingSession: { id: 1, topic: { name: 'Training' }, starts_at: { isBefore: () => false } }
        }, global: { mocks: { $store: store }, stubs: { TextInput: false, BTable: true, BModal: true, BIcon: true, BPopover: true } } });
        const rows = [
            { first_name: 'Alice', last_name: 'Smith', assignments: [{ status: { name: 'active' } }] },
            { first_name: 'Bob', last_name: 'Jones', assignments: [{ status: { name: 'active' } }] },
            { first_name: 'Alice', last_name: 'Retired', assignments: [{ status: { name: 'retired' } }] }
        ];
        await wrapper.setData({ trainableVolunteers: rows });
        assert.strictEqual(input().attributes('placeholder'), 'search first or last'); assert(input().classes().includes('mr-1'));
        await type('SMI'); await timer.advance(249); assert.strictEqual(wrapper.vm.filteredTrainable.length, 2);
        await timer.advance(1); assert.deepStrictEqual(wrapper.vm.filteredTrainable.map(x => x.last_name), ['Smith']);
        await type('jOn'); await input().trigger('change'); assert.deepStrictEqual(wrapper.vm.filteredTrainable.map(x => x.first_name), ['Bob']);
        await type(''); await timer.advance(250); assert.strictEqual(wrapper.vm.filteredTrainable.length, 2);
    });
});
