import assert from 'assert';
import { mount, shallowMount } from '@vue/test-utils';
import { BCard } from 'bootstrap-vue';
import AttestationForm from '../../resources/js/components/attestations/AttestationForm.vue';
import AttestationQuestion from '../../resources/js/components/attestations/forms/AttestationQuestion.vue';
import QuestionBlock from '../../resources/js/components/forms/QuestionBlock.vue';
import BooleanRadioGroup from '../../resources/js/components/forms/inputs/BooleanRadioGroup.vue';
import RadioGroup from '../../resources/js/components/forms/inputs/RadioGroup.vue';
import DeleteButton from '../../resources/js/components/DeleteButton.vue';
import BaselineBasic from '../../resources/js/components/attestations/forms/BaselineBasic.vue';
import BaselineGenetic from '../../resources/js/components/attestations/forms/BaselineGenetic.vue';
import GeneBasic from '../../resources/js/components/attestations/forms/GeneBasic.vue';

describe('Vue 2 compatibility preparation contracts', () => {
    let wrapper;
    afterEach(() => { if (wrapper) wrapper.unmount(); });

    it('preserves card header/footer elements, default content and signature gating', async () => {
        wrapper = mount(AttestationForm, {
            props: { title: 'Training', signable: true },
            global: { components: { BCard } },
            slots: { default: '<p class="instructions">Review training</p>', 'signature-text': '<div>I attest</div>' }
        });
        assert.strictEqual(wrapper.find('.card-header > h2').text(), 'Training');
        assert.strictEqual(wrapper.find('.card-body > .instructions').text(), 'Review training');
        assert.strictEqual(wrapper.find('label[for="sig-checkbox"] > div').text(), 'I attest');
        const submit = wrapper.find('.card-footer > div > button[type="submit"]');
        assert.strictEqual(submit.element.disabled, true);
        await wrapper.find('input[name="signature"]').setChecked();
        assert.strictEqual(submit.element.disabled, false);
        await wrapper.setProps({ signable: false });
        assert.strictEqual(submit.element.disabled, true);
        assert.strictEqual(wrapper.find('input[name="signature"]').element.checked, false);
    });

    it('renders named question/answer slots and forwards numeric input through both radio wrappers', async () => {
        wrapper = mount(AttestationQuestion, { global: { components: { QuestionBlock, BooleanRadioGroup, RadioGroup } }, props: { question: 'Reviewed?', name: 'reviewed', value: 1 } });
        assert.ok(wrapper.text().includes('Reviewed?'));
        assert.strictEqual(wrapper.find('.question-block > .radio-group.ml-3.mt-1').exists(), true);
        assert.strictEqual(wrapper.find('input[value="1"]').element.checked, true);
        await wrapper.find('input[value="0"]').setChecked();
        assert.deepStrictEqual(wrapper.emitted('input'), [[0]]);
        assert.strictEqual(wrapper.emitted('update:modelValue'), undefined);
    });

    it('DeleteButton emits click once without a native MouseEvent payload', async () => {
        let calls = 0;
        let payload;
        wrapper = mount(DeleteButton, { global: { stubs: ['b-icon-x'] }, props: { onClick: (...args) => { calls++; payload = args; } } });
        await wrapper.trigger('click');
        assert.strictEqual(calls, 1);
        assert.deepStrictEqual(payload, []);
        assert.deepStrictEqual(wrapper.emitted('click'), [[]]);
    });

    [BaselineBasic, BaselineGenetic, GeneBasic].forEach((component, index) => {
        const name = ['BaselineBasic', 'BaselineGenetic', 'GeneBasic'][index];
        it(`${name} observes question assignment and recalculates eligibility in both directions`, async () => {
            wrapper = shallowMount(component, {
                props: { attestation: { user: { name: 'Curator', hypothesis_id: 'curator' } } },
                global: { stubs: ['attestation-form', 'question-block'], renderStubDefaultSlot: true }
            });
            const questions = wrapper.findAllComponents(AttestationQuestion);
            assert.strictEqual(questions.length, wrapper.vm.questions.length);
            assert.ok(questions.length > 0);
            assert.strictEqual(wrapper.vm.canSubmit, false);
            questions.forEach(question => question.vm.$emit('input', 1));
            await wrapper.vm.$nextTick();
            assert.ok(wrapper.vm.questions.every(question => question.value === 1));
            assert.strictEqual(wrapper.vm.canSubmit, true);
            questions.at(0).vm.$emit('input', 0);
            await wrapper.vm.$nextTick();
            assert.strictEqual(wrapper.vm.questions[0].value, 0);
            assert.strictEqual(wrapper.vm.canSubmit, false);
        });
    });
});
