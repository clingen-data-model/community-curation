import assert from 'assert';
import { mount } from '@vue/test-utils';
import AttestationForm from '../../resources/js/components/attestations/AttestationForm.vue';

describe('native attestation form card shell', () => {
    let wrapper;
    const originalBack = window.history.back;
    afterEach(() => {
        if (wrapper) wrapper.unmount();
        window.history.back = originalBack;
    });
    function render(signable = true) {
        // Question internals are isolated as slot fixtures; no BCard/CardPlugin.
        return mount(AttestationForm, { props: { title: 'Gene attestation', signable }, slots: {
            default: '<div data-test="questions"><input name="question-fixture" value="Retained answer"></div>',
            'signature-text': '<span data-test="signature-text">I confirm these answers.</span>'
        } });
    }
    function checkbox() { return wrapper.find('#sig-checkbox'); }
    function complete() { return wrapper.find('.card-footer button[type="submit"]'); }

    it('preserves header, body slots and footer order with native Bootstrap 4 structure', async () => {
        wrapper = render();
        assert.ok(wrapper.classes().includes('row'));
        assert.ok(wrapper.classes().includes('justify-content-md-center'));
        const card = wrapper.find('.col-md-8 > .card');
        assert.strictEqual(card.element.tagName, 'DIV');
        assert.deepStrictEqual(Array.from(card.element.children).map(e => e.className), ['card-header', 'card-body', 'card-footer']);
        for (const element of [card, card.find('.card-header'), card.find('.card-body'), card.find('.card-footer')]) {
            assert.strictEqual(element.element.tagName, 'DIV');
            assert.strictEqual(element.attributes('role'), undefined);
        }
        assert.strictEqual(card.find('.card-header > h2').text(), 'Gene attestation');
        const body = card.find('.card-body');
        assert.strictEqual(body.element.firstElementChild.getAttribute('data-test'), 'questions');
        assert.strictEqual(body.find('[name="question-fixture"]').element.value, 'Retained answer');
        assert.strictEqual(body.find('label[for="sig-checkbox"]').text(), 'I confirm these answers.');
        assert.ok(body.find('.d-flex.mt-2.pt-3.border-top').exists());
        assert.strictEqual(body.find('.d-flex').element.style.fontSize, '1rem');
        assert.strictEqual(checkbox().attributes('name'), 'signature');
        assert.strictEqual(checkbox().element.value, '1');
        assert.strictEqual(checkbox().attributes('class'), 'mr-3 pt-1');
        assert.strictEqual(checkbox().element.style.transform, 'scale(1.5)');
        const buttons = card.findAll('.card-footer > div > button');
        assert.deepStrictEqual(buttons.map(b => b.text()), ['Cancel', 'Complete Attestation']);
        assert.strictEqual(buttons[0].attributes('class'), 'btn btn-default');
        assert.strictEqual(buttons[0].attributes('type'), undefined);
        assert.strictEqual(buttons[1].attributes('class'), 'btn btn-primary');
        assert.strictEqual(buttons[1].attributes('type'), 'submit');
        assert.ok(!wrapper.find('b-card').exists());
        await wrapper.setProps({ title: 'Updated title' });
        assert.strictEqual(wrapper.find('h2').text(), 'Updated title');
    });

    it('keeps completion gated by the existing signature checkbox state', async () => {
        wrapper = render();
        assert.strictEqual(wrapper.vm.signature, null);
        assert.strictEqual(checkbox().element.disabled, false);
        assert.strictEqual(checkbox().element.checked, false);
        assert.strictEqual(complete().element.disabled, true);
        await checkbox().setValue(true);
        assert.strictEqual(wrapper.vm.signature, true);
        assert.strictEqual(complete().element.disabled, false);
        await checkbox().setValue(false);
        assert.strictEqual(wrapper.vm.signature, false);
        assert.strictEqual(complete().element.disabled, true);
        assert.strictEqual(wrapper.find('[name="question-fixture"]').element.value, 'Retained answer');
    });

    it('preserves hidden/disabled signing controls and resets the signature when eligibility is withdrawn', async () => {
        wrapper = render(false);
        const region = wrapper.find('.card-body > .d-flex');
        assert.strictEqual(region.element.style.display, 'none');
        assert.strictEqual(checkbox().element.disabled, true);
        assert.strictEqual(complete().element.disabled, true);
        assert.ok(wrapper.find('[data-test="questions"]').exists());
        await wrapper.setProps({ signable: true });
        assert.notStrictEqual(region.element.style.display, 'none');
        assert.strictEqual(checkbox().element.disabled, false);
        await checkbox().setValue(true);
        assert.strictEqual(complete().element.disabled, false);
        await wrapper.setProps({ signable: false });
        assert.strictEqual(wrapper.vm.signature, false);
        assert.strictEqual(checkbox().element.checked, false);
        assert.strictEqual(checkbox().element.disabled, true);
        assert.strictEqual(region.element.style.display, 'none');
        assert.strictEqual(complete().element.disabled, true);
        await wrapper.setProps({ signable: true });
        assert.strictEqual(complete().element.disabled, true);
    });

    it('retains cancel navigation and does not introduce submitting-state gating', async () => {
        wrapper = render(false);
        let calls = 0;
        window.history.back = () => { calls++; };
        const cancel = wrapper.find('.card-footer button.btn-default');
        assert.strictEqual(cancel.element.disabled, false);
        await cancel.trigger('click');
        assert.strictEqual(calls, 1);
        await wrapper.setProps({ signable: true });
        await checkbox().setValue(true);
        await wrapper.setData({ submitting: true });
        // submitting already exists but is not part of the original button gate.
        assert.strictEqual(complete().element.disabled, false);
        assert.strictEqual(cancel.element.disabled, false);
    });
});
