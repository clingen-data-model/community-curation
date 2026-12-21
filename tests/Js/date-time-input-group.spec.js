import assert from 'assert';
import moment from 'moment-timezone';
import { mount } from '@vue/test-utils';
import DateTime from '../../resources/js/components/DateTime.vue';
import DatePicker from '../../resources/js/components/forms/inputs/DatePicker.vue';
import TimePicker from '../../resources/js/components/forms/inputs/TimePicker.vue';

describe('native DateTime input group', () => {
    let wrapper;
    const originalNow = moment.now;
    beforeEach(() => { moment.now = () => Date.UTC(2024, 0, 15, 12); });
    afterEach(() => {
        if (wrapper) wrapper.unmount();
        moment.now = originalNow;
    });
    function render(value = '2024-01-15T10:30:00', attrs = {}) {
        // Real native picker children; no BInputGroup or plugin registration.
        return mount(DateTime, { props: { value, dateInputId: 'date-fixture', timeInputId: 'time-fixture' }, attrs });
    }
    function expectedZone(summer = false) {
        const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        if (zone === 'America/New_York') return summer ? 'EDT' : 'EST';
        if (zone === 'UTC') return 'UTC';
        return moment().tz(zone).format('z');
    }

    it('preserves the native group, picker props/IDs and winter timezone append', () => {
        wrapper = render();
        const group = wrapper.find('.input-group');
        assert.strictEqual(group.element.tagName, 'DIV');
        assert.strictEqual(group.attributes('role'), 'group');
        assert.deepStrictEqual(Array.from(group.element.children).map(e => e.tagName), ['INPUT', 'INPUT', 'DIV']);
        const date = wrapper.findComponent(DatePicker);
        const time = wrapper.findComponent(TimePicker);
        assert.strictEqual(date.props('value'), '2024-01-15');
        assert.strictEqual(time.props('value'), '10:30:00');
        assert.strictEqual(date.attributes('id'), 'date-fixture');
        assert.strictEqual(time.attributes('id'), 'time-fixture');
        assert.strictEqual(date.attributes('class'), 'form-control');
        assert.strictEqual(time.attributes('class'), 'form-control');
        const append = group.find('.input-group-append');
        assert.strictEqual(append.element.tagName, 'DIV');
        assert.strictEqual(append.find('.input-group-text').element.tagName, 'DIV');
        assert.strictEqual(append.text(), expectedZone());
        assert.strictEqual(append.text(), wrapper.vm.currentTimezone);
        assert.ok(!wrapper.find('b-input-group').exists());
        assert.strictEqual(wrapper.emitted('input'), undefined);
        assert.strictEqual(wrapper.emitted('change'), undefined);
    });

    it('keeps timezone display based on current time and resynchronizes picker values on prop changes', async () => {
        moment.now = () => Date.UTC(2024, 6, 15, 12);
        wrapper = render(); // Selected value is in winter; the append still uses the current summer clock.
        assert.strictEqual(wrapper.find('.input-group-text').text(), expectedZone(true));
        await wrapper.setProps({ value: '2024-02-20T15:45:00' });
        assert.strictEqual(wrapper.findComponent(DatePicker).props('value'), '2024-02-20');
        assert.strictEqual(wrapper.findComponent(TimePicker).props('value'), '15:45:00');
        assert.strictEqual(wrapper.find('.input-group-text').text(), expectedZone(true));
        const emitted = wrapper.emitted('input');
        assert.strictEqual(emitted.length, 2); // Existing date and time watchers both fire.
        for (const [value] of emitted) {
            assert.ok(moment.isMoment(value));
            assert.strictEqual(value.format('YYYY-MM-DD HH:mm:ss'), '2024-02-20 15:45:00');
        }
        assert.deepStrictEqual(wrapper.emitted('change'), [[], []]);
    });

    it('preserves Moment input payloads and payload-free change events for real picker blur updates', async () => {
        wrapper = render();
        const date = wrapper.find('input[type="date"]');
        date.element.value = '2024-02-20';
        await date.trigger('blur');
        const first = wrapper.emitted('input')[0];
        assert.strictEqual(first.length, 1);
        assert.ok(moment.isMoment(first[0]));
        assert.strictEqual(first[0].format('YYYY-MM-DD HH:mm:ss'), '2024-02-20 10:30:00');
        assert.deepStrictEqual(wrapper.emitted('change'), [[]]);
        const time = wrapper.find('input[type="time"]');
        time.element.value = '15:45';
        await time.trigger('blur');
        const second = wrapper.emitted('input')[1];
        assert.strictEqual(second.length, 1);
        assert.ok(moment.isMoment(second[0]));
        assert.strictEqual(second[0].format('YYYY-MM-DD HH:mm:ss'), '2024-02-20 15:45:00');
        assert.deepStrictEqual(wrapper.emitted('change'), [[], []]);
        assert.strictEqual(wrapper.emitted('update:modelValue'), undefined);
    });

    it('retains existing null/empty values and disabled-attribute fallthrough without adding normalization', async () => {
        wrapper = render(undefined, { disabled: true });
        // DateTime has no disabled prop/binding: the attribute stays on its outer div.
        assert.ok(Object.prototype.hasOwnProperty.call(wrapper.attributes(), 'disabled'));
        assert.strictEqual(wrapper.find('input[type="date"]').element.disabled, false);
        assert.strictEqual(wrapper.find('input[type="time"]').element.disabled, false);
        await wrapper.setProps({ value: null });
        assert.strictEqual(wrapper.vm.dateValue, 'Invalid date');
        assert.strictEqual(wrapper.vm.timeValue, 'Invalid date');
        assert.strictEqual(wrapper.find('input[type="date"]').element.value, '');
        assert.strictEqual(wrapper.find('input[type="time"]').element.value, '');
        const events = wrapper.emitted('input');
        assert.strictEqual(events.length, 2);
        assert.ok(events.every(([value]) => moment.isMoment(value) && !value.isValid()));
        assert.deepStrictEqual(wrapper.emitted('change'), [[], []]);
        await wrapper.setProps({ value: '' });
        assert.strictEqual(wrapper.vm.dateValue, 'Invalid date');
        assert.strictEqual(wrapper.vm.timeValue, 'Invalid date');
        assert.strictEqual(wrapper.emitted('input').length, 2);
    });
});
