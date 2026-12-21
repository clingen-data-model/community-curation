import assert from 'assert';
import { mount } from '@vue/test-utils';
import DateInput from '../../resources/js/components/forms/inputs/DateInput.vue';
import RadioGroup from '../../resources/js/components/forms/inputs/RadioGroup.vue';

describe('Vue 2 input contracts', () => {
    let wrapper;
    afterEach(() => { if (wrapper) wrapper.unmount(); });

    it('renders DateInput in local calendar time and emits its normalized initial ISO value', () => {
        wrapper = mount(DateInput, { props: { value: '2024-01-15T12:00:00Z' } });
        assert.strictEqual(wrapper.element.value, '2024-01-15');
        assert.deepStrictEqual(wrapper.emitted('input'), [[new Date(2024, 0, 15).toISOString()]]);
        assert.strictEqual(wrapper.emitted('update:modelValue'), undefined);
    });

    it('emits input with an ISO string and change without a payload for a date selection', async () => {
        wrapper = mount(DateInput, { props: { value: null } });
        assert.strictEqual(wrapper.element.value, '');
        assert.strictEqual(wrapper.emitted('input'), undefined);
        wrapper.element.value = '2024-02-20';
        await wrapper.trigger('input');
        await wrapper.trigger('change');
        assert.deepStrictEqual(wrapper.emitted('input'), [[new Date(2024, 1, 20).toISOString()]]);
        assert.deepStrictEqual(wrapper.emitted('change'), [[]]);
    });

    it('characterizes the existing clear-date error without treating it as supported clearing', () => {
        wrapper = mount(DateInput, { props: { value: null } });
        // Invoke the actual input handler directly so Vue does not swallow the known error.
        assert.throws(() => wrapper.vm.handleDateInput({ target: { value: '' } }), RangeError);
        assert.strictEqual(wrapper.emitted('input'), undefined);
    });

    it('selects the initial radio value and emits the exact numeric value on change', async () => {
        wrapper = mount(RadioGroup, { props: {
            value: 1, name: 'baseline-choice',
            options: [{ value: 1, label: 'One' }, { value: 2, label: 'Two' }]
        } });
        const radios = wrapper.findAll('input[type=radio]');
        assert.strictEqual(radios.at(0).element.checked, true);
        assert.strictEqual(radios.at(1).element.checked, false);
        assert.strictEqual(wrapper.emitted('input'), undefined);
        await radios.at(1).setChecked();
        assert.deepStrictEqual(wrapper.emitted('input'), [[2]]);
        assert.deepStrictEqual(wrapper.emitted('change'), [[]]);
        assert.strictEqual(radios.at(0).element.checked, false);
    });
});
