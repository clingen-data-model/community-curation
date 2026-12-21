import assert from 'assert';
import { shallowMount } from '@vue/test-utils';
import CurationActivityDetail from '../../resources/js/components/curation_activities/CurationActivityDetail.vue';

const GroupVolunteerInfoStub = {
    name: 'GroupVolunteerInfoStub',
    props: { assignments: { type: Array, required: true } },
    template: '<div data-test="group-volunteer-info" />'
};

describe('native curation activity card shell', () => {
    let wrapper;
    afterEach(() => { if (wrapper) wrapper.unmount(); });

    function render(props = {}) {
        // No CardPlugin/BCard registration or stub. Never mount the nested table/pagination.
        return shallowMount(CurationActivityDetail, { props, global: {
            stubs: { GroupVolunteerInfo: GroupVolunteerInfoStub }
        } });
    }

    function child() { return wrapper.findComponent({ name: 'GroupVolunteerInfoStub' }); }

    it('renders the native Bootstrap 4 structure, heading link and unchanged child props', () => {
        const group = { name: 'Gene curation', assignments: [{ id: 1 }, { id: 2 }] };
        wrapper = render({ initialGroup: group });
        assert.strictEqual(wrapper.element.tagName, 'DIV');
        assert.ok(wrapper.classes().includes('card'));
        assert.deepStrictEqual(Array.from(wrapper.element.children).map(element => element.className), ['card-header', 'card-body']);
        for (const selector of ['.card-header', '.card-body']) {
            assert.strictEqual(wrapper.find(selector).element.tagName, 'DIV');
            assert.strictEqual(wrapper.find(selector).attributes('role'), undefined);
        }
        assert.strictEqual(wrapper.attributes('role'), undefined);
        const header = wrapper.find('.card-header .d-flex.justify-content-between h3.mb-0');
        assert.strictEqual(header.text(), 'Curation Activities - Gene curation');
        const link = header.find('a');
        assert.strictEqual(link.attributes('href'), '/curation-activities');
        assert.strictEqual(link.text(), 'Curation Activities');
        assert.strictEqual(link.attributes('tabindex'), undefined);
        assert.strictEqual(wrapper.find('.card-body > section > header > h4').text(), '2 Volunteers');
        assert.ok(wrapper.find('.card-body > section > [data-test="group-volunteer-info"]').exists());
        assert.deepStrictEqual(child().props('assignments'), group.assignments);
        assert.strictEqual(child().props('assignments'), wrapper.vm.group.assignments);
    });

    it('preserves the default loading name, zero count and unconditional child', () => {
        wrapper = render();
        assert.strictEqual(wrapper.find('h3').text(), 'Curation Activities - loading...');
        assert.strictEqual(wrapper.find('h4').text(), '0 Volunteers');
        assert.strictEqual(child().exists(), true);
        assert.deepStrictEqual(child().props('assignments'), []);
    });

    it('preserves immediate prop replacement and reactive assignment count updates', async () => {
        wrapper = render({ initialGroup: { name: 'First activity', assignments: [{ id: 1 }] } });
        assert.strictEqual(wrapper.find('h4').text(), '1 Volunteers');
        const next = { name: 'Second activity', assignments: [] };
        await wrapper.setProps({ initialGroup: next });
        assert.strictEqual(wrapper.find('h3').text(), 'Curation Activities - Second activity');
        assert.strictEqual(wrapper.find('h4').text(), '0 Volunteers');
        assert.strictEqual(child().props('assignments'), wrapper.vm.group.assignments);
        assert.deepStrictEqual(child().props('assignments'), []);
        wrapper.vm.group.assignments.push({ id: 2 }, { id: 3 });
        await wrapper.vm.$nextTick();
        assert.strictEqual(wrapper.find('h4').text(), '2 Volunteers');
        assert.deepStrictEqual(child().props('assignments'), [{ id: 2 }, { id: 3 }]);
        assert.strictEqual(wrapper.find('h3 a').attributes('href'), '/curation-activities');
    });
});
