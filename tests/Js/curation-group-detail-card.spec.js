import assert from 'assert';
import { mount } from '@vue/test-utils';
import CurationGroupDetail from '../../resources/js/components/curation_groups/CurationGroupDetail.vue';

const VolunteerStub = {
    name: 'VolunteerBoundary', props: ['assignments'],
    template: '<div data-test="volunteers" />'
};
const NotesStub = {
    name: 'NotesBoundary', props: ['notableType', 'notableId'],
    template: '<div data-test="notes" />'
};
const group = () => ({
    id: 7, name: 'Gene group', curation_activity: { id: 2, name: 'Gene curation' },
    working_group: { name: 'Working group' }, accepting_volunteers: true,
    url: 'https://example.test/group', assignments: [{ id: 3 }, { id: 4 }]
});

describe('native curation group detail card shell', () => {
    let wrapper;
    afterEach(() => { if (wrapper) wrapper.unmount(); });
    function render(props = {}) {
        // No BCard/CardPlugin. Keep all table, note, and network internals isolated.
        return mount(CurationGroupDetail, { props, global: {
            stubs: { GroupVolunteerInfo: VolunteerStub, NotesList: NotesStub }
        } });
    }
    function assertNotes(id) {
        const child = wrapper.findComponent(NotesStub);
        assert.ok(child.exists());
        // Preserve the literal two backslashes in the existing template attribute.
        assert.strictEqual(child.props('notableType'), String.raw`App\\CurationGroup`);
        assert.strictEqual(child.props('notableId'), id);
    }

    it('preserves native header/body structure, links, sections and exact populated child props', () => {
        wrapper = render({ initialGroup: group() });
        assert.strictEqual(wrapper.element.tagName, 'DIV');
        assert.deepStrictEqual(wrapper.classes(), ['card', 'curation-group-detail']);
        assert.deepStrictEqual(Array.from(wrapper.element.children).map(e => e.className), ['card-header', 'card-body']);
        for (const element of [wrapper, wrapper.find('.card-header'), wrapper.find('.card-body')]) {
            assert.strictEqual(element.element.tagName, 'DIV');
            assert.strictEqual(element.attributes('role'), undefined);
        }
        const heading = wrapper.find('.card-header > .d-flex.justify-content-between > h3.mb-0');
        assert.strictEqual(heading.text(), 'Curation Groups - Gene group');
        assert.strictEqual(heading.find('a').text(), 'Curation Groups');
        assert.strictEqual(heading.find('a').attributes('href'), '/curation-groups');
        assert.strictEqual(heading.find('a').element.tabIndex, 0);
        const sections = wrapper.findAll('.card-body > section');
        assert.strictEqual(sections.length, 3);
        assert.ok(sections[0].classes().includes('lead'));
        assert.ok(sections[0].find('dl.row.mb-0').exists());
        assert.deepStrictEqual(sections[0].findAll('dd').map(d => d.text()),
            ['Gene curation', 'Working group', 'Yes', 'https://example.test/group']);
        assert.strictEqual(sections[0].find('a').attributes('href'), '/curation-activities/2');
        assert.strictEqual(sections[1].find('h4').text(), '2 Volunteers');
        assert.strictEqual(sections[2].find('h4').text(), 'Notes');
        assert.strictEqual(wrapper.findComponent(VolunteerStub).props('assignments'), wrapper.vm.group.assignments);
        assert.deepStrictEqual(wrapper.findComponent(VolunteerStub).props('assignments'), group().assignments);
        assertNotes(7);
        assert.ok(!wrapper.find('b-card').exists());
    });

    it('preserves loading defaults, zero volunteers and the unconditional notes child', () => {
        wrapper = render();
        assert.strictEqual(wrapper.find('h3').text(), 'Curation Groups - loading...');
        assert.deepStrictEqual(wrapper.findAll('dd').map(d => d.text()), ['loading...', 'loading...', 'Yes', '--']);
        assert.strictEqual(wrapper.find('.card-body a').attributes('href'), '/curation-activities/0');
        assert.strictEqual(wrapper.find('h4').text(), '0 Volunteers');
        assert.ok(!wrapper.findComponent(VolunteerStub).exists());
        assertNotes(undefined); // The existing default group has no id; do not invent one.
    });

    it('preserves prop replacement, metadata fallbacks and both volunteer visibility branches', async () => {
        wrapper = render({ initialGroup: group() });
        const next = { ...group(), id: 8, name: 'Replacement', working_group: null,
            accepting_volunteers: false, url: null, assignments: [] };
        await wrapper.setProps({ initialGroup: next });
        assert.strictEqual(wrapper.find('h3').text(), 'Curation Groups - Replacement');
        assert.deepStrictEqual(wrapper.findAll('dd').map(d => d.text()), ['Gene curation', '--', 'No', '--']);
        assert.strictEqual(wrapper.find('h4').text(), '0 Volunteers');
        assert.ok(!wrapper.findComponent(VolunteerStub).exists());
        assertNotes(8);
        wrapper.vm.group.assignments.push({ id: 9 });
        await wrapper.vm.$nextTick();
        assert.strictEqual(wrapper.find('h4').text(), '1 Volunteers');
        assert.strictEqual(wrapper.findComponent(VolunteerStub).props('assignments'), wrapper.vm.group.assignments);
        assert.deepStrictEqual(wrapper.findComponent(VolunteerStub).props('assignments'), [{ id: 9 }]);
        wrapper.vm.group.assignments.splice(0);
        await wrapper.vm.$nextTick();
        assert.strictEqual(wrapper.find('h4').text(), '0 Volunteers');
        assert.ok(!wrapper.findComponent(VolunteerStub).exists());
        assertNotes(8);
    });
});
