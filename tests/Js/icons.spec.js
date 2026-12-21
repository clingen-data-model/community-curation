import assert from 'assert';
import fs from 'fs';
import { mount, shallowMount } from '@vue/test-utils';
import Icon from '../../resources/js/components/ui/Icon.vue';
import StickyFooter from '../../resources/js/components/StickyFooter.vue';
import DeleteButton from '../../resources/js/components/DeleteButton.vue';
import NotesList from '../../resources/js/components/notes/NotesList.vue';
import AssignmentSummaryColumn from '../../resources/js/components/volunteers/assignments/AssignmentSummaryColumn.vue';
import AttendeesManager from '../../resources/js/components/training_sessions/AttendeesManager.vue';
import InvitedAttendees from '../../resources/js/components/training_sessions/InvitedAttendees.vue';

const names = ['arrow-clockwise', 'box-arrow-up-right', 'chevron-down', 'chevron-up', 'exclamation-triangle-fill', 'pencil', 'person-badge-fill', 'trash', 'x'];
const TableSlots = { props: ['items'], template: '<div><div v-for="item in items" :key="item.id"><slot name="cell(training_sessions_count)" :item="item"/><slot name="cell(id)" :item="item"/></div></div>' };
const session = () => ({ id: 1, topic: { name: 'Training' }, starts_at: { isBefore: () => false } });
const member = (values = {}) => ({ id: 7, first_name: 'Alice', last_name: 'Smith', assignments: [{ status: { name: 'active' } }], training_sessions_count: 1, already_clingen_member: true, already_member_groups: [], ...values });

describe('app-owned icons', () => {
    let wrapper;
    afterEach(() => { if (wrapper) { wrapper.unmount(); wrapper = null; } });

    it('renders all nine active shapes as native currentColor SVGs without IconsPlugin', () => {
        wrapper = mount({ components: { Icon }, data: () => ({ names }), template: '<div><Icon v-for="name in names" :key="name" :name="name"/></div>' });
        const icons = wrapper.findAll('svg'); assert.strictEqual(icons.length, 9);
        icons.forEach((icon, index) => {
            assert.strictEqual(icon.attributes('data-icon'), names[index]);
            assert.strictEqual(icon.attributes('viewBox'), '0 0 16 16');
            assert.strictEqual(icon.attributes('width'), '1em'); assert.strictEqual(icon.attributes('height'), '1em');
            assert.strictEqual(icon.attributes('fill'), 'currentColor'); assert.strictEqual(icon.attributes('focusable'), 'false');
            assert(icon.findAll('path').length > 0); assert.strictEqual(icon.attributes('aria-hidden'), 'true');
        });
    });

    it('preserves variant/classes/styles and separates meaningful from decorative icons', async () => {
        wrapper = mount(Icon, { props: { name: 'person-badge-fill', label: 'Already a ClinGen member', variant: 'danger' }, attrs: { class: 'mr-2', style: 'font-size: 2em' } });
        assert.strictEqual(wrapper.attributes('role'), 'img'); assert.strictEqual(wrapper.attributes('aria-label'), 'Already a ClinGen member');
        assert.strictEqual(wrapper.find('title').text(), 'Already a ClinGen member');
        assert(wrapper.classes().includes('text-danger')); assert(wrapper.classes().includes('mr-2'));
        assert.strictEqual(wrapper.element.style.fontSize, '2em');
        await wrapper.setProps({ label: undefined });
        assert.strictEqual(wrapper.attributes('aria-hidden'), 'true'); assert.strictEqual(wrapper.attributes('role'), undefined);
    });

    it('updates footer icon, size and accessible action independently for multiple instances', async () => {
        wrapper = mount({ components: { StickyFooter }, template: '<div><StickyFooter>First</StickyFooter><StickyFooter>Second</StickyFooter></div>' });
        const footers = wrapper.findAllComponents(StickyFooter);
        const toggle = footers[0].find('button');
        assert.strictEqual(toggle.attributes('aria-label'), 'Collapse footer'); assert(toggle.classes().includes('btn-sm'));
        assert.strictEqual(footers[0].find('svg').attributes('data-icon'), 'chevron-down');
        await toggle.trigger('click');
        assert.strictEqual(toggle.attributes('aria-label'), 'Expand footer'); assert.strictEqual(toggle.attributes('aria-expanded'), 'false');
        assert(toggle.classes().includes('btn-xxs')); assert.strictEqual(footers[0].find('.container').exists(), false);
        assert.strictEqual(footers[0].find('svg').attributes('data-icon'), 'chevron-up');
        assert.strictEqual(footers[1].find('svg').attributes('data-icon'), 'chevron-down');
        await toggle.trigger('click'); assert.strictEqual(footers[0].find('.container').text(), 'First');
    });

    it('retains delete click emission, native disabled behavior, red X and accessible name', async () => {
        wrapper = mount({ components: { DeleteButton }, data: () => ({ disabled: false, clicks: 0 }), template: '<DeleteButton :disabled="disabled" title="Delete entry" @click="clicks++"/>' });
        assert.strictEqual(wrapper.find('button').attributes('aria-label'), 'Delete');
        assert.strictEqual(wrapper.find('button').attributes('title'), 'Delete entry');
        assert(wrapper.find('svg').classes().includes('text-danger')); assert.strictEqual(wrapper.find('svg').attributes('data-icon'), 'x');
        await wrapper.find('button').trigger('click'); assert.strictEqual(wrapper.vm.clicks, 1);
        await wrapper.setData({ disabled: true }); wrapper.find('button').element.click();
        assert.strictEqual(wrapper.vm.clicks, 1); assert.strictEqual(wrapper.find('button').element.disabled, true);
    });

    it('names note actions and retains edit/delete wiring', async () => {
        const note = { id: 1, content: 'Note', created_at: '2024-01-15', creator: { name: 'Alice' } };
        wrapper = shallowMount(NotesList, { props: { initialNotes: [note], notableType: 'App\\User', notableId: 7 }, global: { stubs: { AppIcon: false, BModal: true } } });
        const edit = wrapper.find('[aria-label="Edit note"]'), remove = wrapper.find('[aria-label="Delete note"]');
        assert.strictEqual(edit.find('svg').attributes('data-icon'), 'pencil'); assert.strictEqual(remove.find('svg').attributes('data-icon'), 'trash');
        await edit.trigger('click'); assert.strictEqual(wrapper.vm.currentNote.id, 1); assert.strictEqual(wrapper.vm.showingCreateForm, true);
        let selected; wrapper.vm.deleteNote = value => { selected = value; }; await remove.trigger('click'); assert.strictEqual(selected.id, 1);
    });

    it('retains external group link text, URL, target and title with a decorative icon', () => {
        wrapper = shallowMount(AssignmentSummaryColumn, { props: { assignment: { hasSubAssignments: () => true, assignable: {}, sub_assignments: [{ id: 1, assignable: { name: 'Group', url: '/group/1' } }] } }, global: { stubs: { AppIcon: false, OnlyVolunteer: true, NonVolunteer: true } } });
        const link = wrapper.find('a'); assert.strictEqual(link.text(), 'Group'); assert.strictEqual(link.attributes('href'), '/group/1');
        assert.strictEqual(link.attributes('target'), 'curation-group'); assert.strictEqual(link.attributes('title'), 'curation group info page');
        assert.strictEqual(link.find('svg').attributes('data-icon'), 'box-arrow-up-right'); assert.strictEqual(link.find('svg').attributes('aria-hidden'), 'true');
    });

    it('preserves attendance/member conditions, colors, popover targets and stopped status action', async () => {
        wrapper = shallowMount({ ...AttendeesManager, mounted() {} }, { props: { trainingSession: session() }, global: { stubs: { AppIcon: false, BTable: TableSlots, BPopover: true, BModal: true } } });
        await wrapper.setData({ trainableVolunteers: [member(), member({ id: 8, training_sessions_count: 0, already_clingen_member: false })] });
        const action = wrapper.find('[aria-label="Update volunteer status"]');
        assert.strictEqual(action.element.tagName, 'BUTTON'); assert.strictEqual(action.attributes('type'), 'button');
        assert.strictEqual(wrapper.findAll('[data-icon="exclamation-triangle-fill"]').length, 1);
        assert(action.find('svg').attributes('style').includes('#ffc107') || action.find('svg').element.style.color === 'rgb(255, 193, 7)');
        const badge = wrapper.find('[data-icon="person-badge-fill"]'); assert.strictEqual(badge.attributes('aria-label'), 'Already a ClinGen member');
        assert(badge.attributes('style').toLowerCase().includes('steelblue'));
        assert(wrapper.find('#attendence-warning-7').exists()); assert(wrapper.find('#already-clingen-member-7').exists());
        let bubbled = 0; wrapper.element.addEventListener('click', () => bubbled++);
        await action.trigger('click'); assert.strictEqual(bubbled, 0); assert.strictEqual(wrapper.vm.showUpdateStatus, true); assert.strictEqual(wrapper.vm.currentVolunteer.id, 7);
        await wrapper.setData({ trainableVolunteers: [member({ training_sessions_count: 0, already_clingen_member: false })] });
        assert.strictEqual(wrapper.findAll('svg').length, 0);
    });

    it('retains invited-member indicator condition and meaning without changing attendee controls', async () => {
        wrapper = shallowMount({ ...InvitedAttendees, mounted() {} }, { props: { trainingSession: session() }, global: { stubs: { AppIcon: false, BTable: TableSlots, BPopover: true } } });
        await wrapper.setData({ attendees: [member(), member({ id: 8, already_clingen_member: false })] });
        assert.strictEqual(wrapper.findAll('svg').length, 1); assert.strictEqual(wrapper.find('svg').attributes('data-icon'), 'person-badge-fill');
        assert.strictEqual(wrapper.find('svg').attributes('aria-label'), 'Already a ClinGen member');
        assert(wrapper.find('#already-clingen-member-7').exists());
        await wrapper.setData({ attendees: [member({ already_clingen_member: false })] }); assert.strictEqual(wrapper.find('svg').exists(), false);
    });

    it('compiles the real Blade refresh control with its label and original click action', async () => {
        const source = fs.readFileSync('resources/views/layouts/app.blade.php', 'utf8');
        const template = source.match(/<button[^>]*v-on:click="refreshUser"[\s\S]*?<\/button>/)[0];
        wrapper = mount({ components: { AppIcon: Icon }, template, data: () => ({ calls: 0 }), methods: { refreshUser() { this.calls++; } } });
        assert.strictEqual(wrapper.text(), 'Refresh session user'); assert.strictEqual(wrapper.find('svg').attributes('data-icon'), 'arrow-clockwise');
        assert.strictEqual(wrapper.find('svg').attributes('aria-hidden'), 'true'); await wrapper.trigger('click'); assert.strictEqual(wrapper.vm.calls, 1);
    });
});
