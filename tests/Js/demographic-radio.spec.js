import assert from 'assert';
import { mount, flushPromises } from '@vue/test-utils';
import DemographicInfo from '../../resources/js/components/volunteers/partials/DemographicInfo.vue';

const Slot = { template: '<div><slot /></div>' };
const Question = { template: '<section><slot name="question-text"/><slot name="answer-block"/></section>' };
const descriptions = [
    { id: 2, name: 'Numeric ID', active: 1 }, { id: '3', name: 'String ID', active: 1 },
    { id: 4, name: 'Inactive', active: 0 }, { id: 100, name: 'Server Other', active: 1 }
];
const educationLabels = ['Some high school education', 'High school diploma', "Bachelor's degree", "Master's degree", 'M.D.', 'Ph.D.', 'Other'];

describe('native demographic radios', () => {
    let wrapper, originalAxios, calls;
    beforeEach(() => {
        originalAxios = window.axios;
        calls = [];
        window.axios = {
            get: () => Promise.resolve({ data: { data: descriptions } }),
            put: (url, data) => { calls.push({ url, data }); return Promise.resolve({ data: {} }); }
        };
    });
    afterEach(() => { if (wrapper) wrapper.unmount(); window.axios = originalAxios; });
    const volunteer = () => ({ id: 7, hasDemographicInfo: () => false, application: {
        self_desc: { rawValue: null }, highest_ed: { rawValue: null }, race_ethnicity: { rawValue: 1 }
    } });
    const globalOptions = () => ({
        // No BootstrapVue radio components or plugin; isolate unrelated UI.
        stubs: {
            BModal: Slot, QuestionBlock: Question, BCollapse: Slot,
            TextInput: {
                props: ['value'], emits: ['input'],
                template: '<input data-test="details" :value="value" @input="$emit(\'input\', $event.target.value)">'
            }
        },
        directives: { 'b-toggle': {} },
        mocks: { $store: { getters: { getUser: { id: 1, getPreference: () => 0 } }, commit: () => {} } }
    });
    async function render(data = {}) {
        wrapper = mount(DemographicInfo, { props: { volunteer: volunteer() }, data: () => data, global: globalOptions() });
        await flushPromises();
        wrapper.vm.setResponded = () => {};
    }
    const group = index => wrapper.findAll('[role="radiogroup"]')[index];
    const radios = index => group(index).findAll('input[type="radio"]');
    const selected = index => radios(index).map(x => x.element.checked);

    it('renders independent labelled Bootstrap 4 groups with null defaults and original option order', async () => {
        await render();
        assert.strictEqual(wrapper.vm.selfDesc, null);
        assert.strictEqual(wrapper.vm.education, null);
        assert.deepStrictEqual(group(0).findAll('label').map(x => x.text()), ['Numeric ID', 'String ID', 'Other']);
        assert.deepStrictEqual(group(1).findAll('label').map(x => x.text()), educationLabels);
        assert.deepStrictEqual(radios(0).map(x => x.element._value), [2, '3', '100']);
        assert.deepStrictEqual(radios(1).map(x => x.element._value), ['1', '2', '3', '4', '5', '6', '100']);
        assert.notStrictEqual(radios(0)[0].attributes('name'), radios(1)[0].attributes('name'));
        for (const index of [0, 1]) {
            assert(selected(index).every(x => !x));
            assert(group(index).classes().includes('pl-2'));
            assert.strictEqual(group(index).attributes('tabindex'), '-1');
            assert.strictEqual(group(index).findAll('.custom-control-inline').length, 0);
            radios(index).forEach(input => {
                assert(input.classes().includes('custom-control-input'));
                assert.strictEqual(input.attributes('name'), group(index).attributes('id'));
                assert(group(index).findAll('label').some(label => label.attributes('for') === input.attributes('id')));
            });
            assert.strictEqual(group(index).find('.form-inline input[type="radio"]').element, radios(index).at(-1).element);
        }
    });

    it('preserves numeric/string scalar types and switches only the intended group', async () => {
        await render();
        await radios(0)[0].setValue();
        assert.strictEqual(wrapper.vm.selfDesc, 2);
        assert.strictEqual(wrapper.vm.education, null);
        await radios(1)[2].setValue();
        assert.strictEqual(wrapper.vm.education, '3');
        assert.strictEqual(wrapper.vm.selfDesc, 2);
        await radios(0)[1].setValue();
        assert.strictEqual(wrapper.vm.selfDesc, '3');
        assert.deepStrictEqual(selected(0), [false, true, false]);
        assert.deepStrictEqual(selected(1), [false, false, true, false, false, false, false]);
        await radios(0)[2].setValue(); await radios(1)[6].setValue();
        assert.strictEqual(wrapper.vm.selfDesc, '100');
        assert.strictEqual(wrapper.vm.education, '100');
    });

    it('reflects initial data and model replacements without coercing incoming values', async () => {
        await render({ selfDesc: 2, education: '6' });
        assert.deepStrictEqual(selected(0), [true, false, false]);
        assert(selected(1)[5]);
        await wrapper.setData({ selfDesc: '3', education: 2 });
        assert.deepStrictEqual(selected(0), [false, true, false]);
        assert(selected(1)[1]);
        assert.strictEqual(wrapper.vm.education, 2);
        await wrapper.setData({ selfDesc: null, education: null });
        assert(selected(0).every(x => !x)); assert(selected(1).every(x => !x));
    });

    it('retains both Other details when hidden and preserves loose sentinel conditions', async () => {
        await render();
        await radios(0)[2].setValue(); await radios(1)[6].setValue();
        await group(0).find('[data-test="details"]').setValue('Self detail');
        await group(1).find('[data-test="details"]').setValue('Education detail');
        await radios(0)[0].setValue(); await radios(1)[0].setValue();
        assert.strictEqual(wrapper.findAll('[data-test="details"]').length, 0);
        assert.strictEqual(wrapper.vm.selfDescOther, 'Self detail');
        assert.strictEqual(wrapper.vm.educationOther, 'Education detail');
        await wrapper.setData({ selfDesc: 100, education: 100 });
        assert.strictEqual(group(0).find('[data-test="details"]').element.value, 'Self detail');
        assert.strictEqual(group(1).find('[data-test="details"]').element.value, 'Education detail');
        assert.strictEqual(wrapper.vm.selfDesc, 100); assert.strictEqual(wrapper.vm.education, 100);
    });

    it('saves exact scalar payloads and retained detail, then emits updated and resets', async () => {
        await render();
        for (const [selfDesc, education, detail] of [[2, '6', 'Retained'], ['100', '100', 'Other'], [null, null, null]]) {
            await wrapper.setData({ selfDesc, education, selfDescOther: detail, educationOther: detail, formVisible: true });
            wrapper.vm.submitDemographics();
            assert.strictEqual(wrapper.vm.formVisible, false);
            await flushPromises();
            assert.deepStrictEqual(calls.at(-1), {
                url: '/api/volunteers/7/demographics/', data: {
                    self_desc: selfDesc, self_desc_other: detail, highest_ed: education, highest_ed_other: detail,
                    race_ethnicity: null, race_ethnicity_other_detail: null
                }
            });
            assert.strictEqual(wrapper.vm.selfDesc, null); assert.strictEqual(wrapper.vm.education, null);
            assert.strictEqual(wrapper.vm.selfDescOther, null); assert.strictEqual(wrapper.vm.educationOther, null);
            assert.strictEqual(wrapper.vm.submitting, false);
        }
        assert.deepStrictEqual(wrapper.emitted('updated'), [[], [], []]);
    });

    it('preserves cancel/reset and independent volunteer visibility gates', async () => {
        await render({ selfDesc: '100', education: '100', selfDescOther: 'A', educationOther: 'B', formVisible: true });
        wrapper.vm.cancelForm(); await flushPromises();
        assert.deepStrictEqual(wrapper.emitted('responded'), [[]]);
        assert.strictEqual(wrapper.vm.selfDesc, null); assert.strictEqual(wrapper.vm.education, null);
        assert.strictEqual(wrapper.vm.selfDescOther, null); assert.strictEqual(wrapper.vm.educationOther, null);
        assert.strictEqual(wrapper.vm.formVisible, false); assert.strictEqual(calls.length, 0);
        const prop = volunteer(); prop.application.self_desc.rawValue = 2;
        await wrapper.setProps({ volunteer: prop });
        assert.strictEqual(wrapper.findAll('[role="radiogroup"]').length, 1);
        assert.deepStrictEqual(group(0).findAll('label').map(x => x.text()), educationLabels);
        await wrapper.setProps({ volunteer: { ...prop, application: { ...prop.application, highest_ed: { rawValue: '3' } } } });
        assert.strictEqual(wrapper.findAll('input[type="radio"]').length, 0);
    });

    it('keeps IDs and radio names distinct across component instances in one app', async () => {
        wrapper = mount({ components: { DemographicInfo }, data: () => ({ volunteer: volunteer() }),
            template: '<div><DemographicInfo :volunteer="volunteer"/><DemographicInfo :volunteer="volunteer"/></div>'
        }, { global: globalOptions() });
        await flushPromises();
        const inputs = wrapper.findAll('input[type="radio"]');
        assert.strictEqual(new Set(inputs.map(x => x.attributes('id'))).size, 20);
        assert.strictEqual(new Set(inputs.map(x => x.attributes('name'))).size, 4);
        await inputs[0].setValue(); await inputs[10].setValue();
        assert(inputs[0].element.checked); assert(inputs[10].element.checked);
    });
});
