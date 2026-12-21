import assert from 'assert';
import { mount, flushPromises } from '@vue/test-utils';
import DemographicInfo from '../../resources/js/components/volunteers/partials/DemographicInfo.vue';

const Slot = { template: '<div><slot /></div>' };
const Question = { template: '<section><slot name="question-text"/><slot name="answer-block"/></section>' };
const options = [
    'American Indian or Alaska Native', 'Asian', 'Black or African American',
    'Hispanic or Latino', 'Native Hawaiian or Other Pacific Islander', 'White'
];

describe('native demographic checkboxes', () => {
    let wrapper, originalAxios, calls, preferenceUpdates;
    beforeEach(() => {
        originalAxios = window.axios;
        calls = [];
        preferenceUpdates = 0;
        window.axios = {
            get: () => Promise.resolve({ data: { data: [] } }),
            put: (url, data) => {
                calls.push({ url, data });
                return Promise.resolve({ data: { data: {} } });
            }
        };
    });
    afterEach(() => {
        if (wrapper) wrapper.unmount();
        window.axios = originalAxios;
    });
    async function render(data = {}) {
        wrapper = mount(DemographicInfo, {
            props: { volunteer: { id: 7, hasDemographicInfo: () => false, application: {
                self_desc: { rawValue: 1 }, highest_ed: { rawValue: 1 }, race_ethnicity: { rawValue: null }
            } } },
            data: () => data,
            global: {
                // Deliberately no checkbox components or BootstrapVue plugin.
                stubs: {
                    BModal: Slot, QuestionBlock: Question, BCollapse: Slot,
                    BFormRadio: true, BFormRadioGroup: Slot,
                    TextInput: {
                        props: ['value'], emits: ['input'],
                        template: '<input data-test="other" :value="value" @input="$emit(\'input\', $event.target.value)">'
                    }
                },
                directives: { 'b-toggle': {} },
                mocks: { $store: { getters: { getUser: { id: 1, getPreference: () => 0 } }, commit: () => {} } }
            }
        });
        await flushPromises();
        wrapper.vm.setResponded = () => { preferenceUpdates++; };
    }
    const checks = () => wrapper.findAll('input[type="checkbox"]');
    const selected = () => checks().map(input => input.element.checked);

    it('renders seven associated native Bootstrap 4 controls and preserves the unanswered null', async () => {
        await render();
        assert.strictEqual(wrapper.vm.race, null);
        assert.strictEqual(checks().length, 7);
        assert.deepStrictEqual(checks().map(input => input.element.value), [...options, '100']);
        assert.deepStrictEqual(wrapper.findAll('.custom-control-label').map(label => label.text()), [...options, 'Other']);
        const group = wrapper.find('[role="group"]');
        assert(group.classes().includes('pl-2'));
        assert.strictEqual(group.attributes('tabindex'), '-1');
        assert.strictEqual(new Set(checks().map(input => input.attributes('id'))).size, 7);
        checks().forEach(input => {
            assert(input.classes().includes('custom-control-input'));
            assert.strictEqual(input.attributes('name'), group.attributes('id'));
            assert(wrapper.findAll('label').some(label => label.attributes('for') === input.attributes('id')));
        });
        assert.strictEqual(wrapper.findAll('.custom-control-inline').length, 0);
        assert.strictEqual(wrapper.find('.form-inline input[type="checkbox"]').element, checks()[6].element);
        assert(!wrapper.find('[data-test="other"]').exists());
    });

    it('adds exact strings and numeric Other from null, retaining selection order on removal', async () => {
        await render();
        await checks()[5].setValue(true);
        await checks()[1].setValue(true);
        await checks()[6].setValue(true);
        assert.deepStrictEqual([...wrapper.vm.race], ['White', 'Asian', 100]);
        await checks()[1].setValue(false);
        assert.deepStrictEqual([...wrapper.vm.race], ['White', 100]);
        await checks()[5].setValue(false);
        await checks()[6].setValue(false);
        assert.deepStrictEqual([...wrapper.vm.race], []);
    });

    it('reflects initial data and replacement arrays without changing stored values', async () => {
        await render({ race: ['Asian', 100] });
        assert.deepStrictEqual(selected(), [false, true, false, false, false, false, true]);
        await wrapper.setData({ race: ['White', 'Black or African American'] });
        assert.deepStrictEqual(selected(), [false, false, true, false, false, true, false]);
        assert.deepStrictEqual([...wrapper.vm.race], ['White', 'Black or African American']);
        await wrapper.setData({ race: null });
        assert(selected().every(value => !value));
        assert.strictEqual(wrapper.vm.race, null);
    });

    it('retains Other text across toggles and keeps the numeric sentinel visibility condition', async () => {
        await render();
        await checks()[6].setValue(true);
        await wrapper.find('[data-test="other"]').setValue('Retained detail');
        assert.strictEqual(wrapper.vm.raceOther, 'Retained detail');
        await checks()[6].setValue(false);
        assert(!wrapper.find('[data-test="other"]').exists());
        assert.strictEqual(wrapper.vm.raceOther, 'Retained detail');
        await checks()[6].setValue(true);
        assert.strictEqual(wrapper.find('[data-test="other"]').element.value, 'Retained detail');
        await wrapper.setData({ race: ['100'] });
        assert(!wrapper.find('[data-test="other"]').exists());
        assert.deepStrictEqual([...wrapper.vm.race], ['100']);
    });

    it('preserves save payloads, updated event and reset for selected, deselected and untouched answers', async () => {
        await render();
        for (const race of [['Asian', 100], [], null]) {
            const detail = race === null ? null : 'Retained detail';
            await wrapper.setData({ race, raceOther: detail, formVisible: true });
            wrapper.vm.submitDemographics();
            assert.strictEqual(wrapper.vm.formVisible, false);
            await flushPromises();
            assert.deepStrictEqual(calls.at(-1), {
                url: '/api/volunteers/7/demographics/',
                data: { self_desc: null, self_desc_other: null, highest_ed: null, highest_ed_other: null,
                    race_ethnicity: race === null ? null : JSON.stringify(race), race_ethnicity_other_detail: detail }
            });
            assert.strictEqual(wrapper.vm.race, null);
            assert.strictEqual(wrapper.vm.raceOther, null);
            assert.strictEqual(wrapper.vm.submitting, false);
        }
        assert.strictEqual(preferenceUpdates, 2);
        assert.deepStrictEqual(wrapper.emitted('updated'), [[], [], []]);
    });

    it('keeps cancel/reset events and the existing volunteer question visibility gate', async () => {
        await render({ race: [100], raceOther: 'Detail', formVisible: true });
        wrapper.vm.cancelForm();
        await flushPromises();
        assert.deepStrictEqual(wrapper.emitted('responded'), [[]]);
        assert.strictEqual(wrapper.vm.race, null);
        assert.strictEqual(wrapper.vm.raceOther, null);
        assert.strictEqual(wrapper.vm.formVisible, false);
        assert.strictEqual(calls.length, 0);
        await wrapper.setProps({ volunteer: { ...wrapper.props('volunteer'), application: {
            ...wrapper.props('volunteer').application, race_ethnicity: { rawValue: 'Asian' }
        } } });
        assert.strictEqual(checks().length, 0);
    });
});
