import assert from 'assert';
import fs from 'fs';
import { mount, shallowMount, flushPromises, config } from '@vue/test-utils';
import ActionDropdown from '../../resources/js/components/ui/ActionDropdown.vue';
import SectionTabs from '../../resources/js/components/ui/SectionTabs.vue';
import VolunteerDetail from '../../resources/js/components/volunteers/VolunteerDetail.vue';
import TrainingSessionDetail from '../../resources/js/components/training_sessions/TrainingSessionDetail.vue';
import TrainingSessionList from '../../resources/js/components/training_sessions/TrainingSessionList.vue';
import DemographicInfo from '../../resources/js/components/volunteers/partials/DemographicInfo.vue';
import SurveyResponses from '../../resources/js/components/volunteers/partials/tabs/SurveyResponses.vue';

const Slot = { template: '<div><slot /></div>' };
const Question = { template: '<section><slot name="question-text"/><slot name="answer-block"/></section>' };
const user = { isProgrammer: () => false, isAdmin: () => true, isAdminOrProgrammer: () => true, hasPermission: () => true, getPreference: () => 0 };
const store = { state: { user }, getters: { getUser: user } };
const volunteer = { id: 7, name: 'Volunteer', volunteer_type_id: 1, application: {
    self_desc: { rawValue: 1 }, highest_ed: { rawValue: 1 }, race_ethnicity: { rawValue: null }
} };
describe('small BootstrapVue category replacements', () => {
    let wrapper, errors, originalErrorHandler, originalCreateRange;
    beforeEach(() => {
        errors = [];
        originalErrorHandler = config.global.config.errorHandler;
        config.global.config.errorHandler = error => errors.push(error);
        // jsdom 15 has no Range API. Supply only the common-ancestor operation
        // Popper needs; these tests exercise interactions, not layout geometry.
        originalCreateRange = document.createRange;
        if (!originalCreateRange) document.createRange = () => ({
            setStart(node) { this.start = node; }, setEnd(node) { this.end = node; },
            get commonAncestorContainer() {
                let node = this.start;
                while (node && !node.contains(this.end)) node = node.parentNode;
                return node;
            }
        });
    });
    afterEach(() => {
        if (wrapper) { wrapper.unmount(); wrapper = null; }
        document.body.innerHTML = ''; localStorage.clear();
        config.global.config.errorHandler = originalErrorHandler;
        document.createRange = originalCreateRange;
        if (errors.length) throw errors[0];
    });
    const dropdown = () => wrapper.findComponent(ActionDropdown);

    it('opens, invokes an action once, closes, and preserves right alignment', async () => {
        wrapper = mount({ components: { ActionDropdown }, data: () => ({ calls: 0 }),
            template: '<action-dropdown text="Actions" right><li><button class="dropdown-item" @click="calls++">Run</button></li></action-dropdown>'
        });
        const toggle = wrapper.find('.dropdown-toggle');
        assert.strictEqual(toggle.attributes('aria-expanded'), 'false');
        await toggle.trigger('click');
        assert(wrapper.find('.dropdown-menu').classes().includes('dropdown-menu-right'));
        assert.strictEqual(toggle.attributes('aria-expanded'), 'true');
        await wrapper.find('.dropdown-item').trigger('click');
        assert.strictEqual(wrapper.vm.calls, 1);
        assert.strictEqual(toggle.attributes('aria-expanded'), 'false');
    });

    it('closes on outside click or focus and returns focus to the toggle on Escape', async () => {
        wrapper = mount(ActionDropdown, { attachTo: document.body, props: { text: 'Actions' }, slots: { default: '<li><button class="dropdown-item">Run</button></li>' } });
        await wrapper.find('button').trigger('click');
        document.body.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); await flushPromises();
        assert.strictEqual(wrapper.vm.open, false);
        await wrapper.find('button').trigger('click');
        await wrapper.find('.dropdown-item').trigger('keydown', { key: 'Escape' });
        assert.strictEqual(wrapper.vm.open, false);
        assert.strictEqual(document.activeElement, wrapper.find('.dropdown-toggle').element);
        await wrapper.find('button').trigger('click');
        const outside = document.createElement('button'); document.body.appendChild(outside); outside.focus();
        await flushPromises(); assert.strictEqual(wrapper.vm.open, false);
    });

    it('supports keyboard movement, disabled items, and a disabled toggle', async () => {
        wrapper = mount(ActionDropdown, { attachTo: document.body, slots: { default: '<li><button class="dropdown-item">First</button><button disabled class="dropdown-item">Disabled</button><a href="#last" class="dropdown-item">Last</a></li>' } });
        await wrapper.find('.dropdown-toggle').trigger('keydown', { key: 'ArrowDown' });
        assert.strictEqual(document.activeElement.textContent, 'First');
        await wrapper.find('.dropdown-item').trigger('keydown', { key: 'ArrowDown' });
        assert.strictEqual(document.activeElement.textContent, 'Last');
        await wrapper.setProps({ disabled: true });
        assert.strictEqual(wrapper.vm.open, false);
        assert.strictEqual(wrapper.find('.dropdown-toggle').element.disabled, true);
    });

    it('preserves volunteer action visibility and status/convert handlers', async () => {
        wrapper = shallowMount(VolunteerDetail, { props: { id: 7, initialVolunteer: volunteer }, global: {
            mocks: { $store: store }, stubs: { ActionDropdown: false, BModal: true, NonVolunteer: true, OnlyThisVolunteer: true }
        } });
        assert.deepStrictEqual(wrapper.findAll('.dropdown-item').map(x => x.text()), ['Update Status', 'Make Comprehensive', 'Impersonate this volunteer']);
        await wrapper.findAll('.dropdown-item')[0].trigger('click'); assert.strictEqual(wrapper.vm.showStatusForm, true);
        await wrapper.findAll('.dropdown-item')[1].trigger('click'); assert.strictEqual(wrapper.vm.showVolunteerTypeForm, true);
        await wrapper.setData({ volunteer: { ...volunteer, isComprehensive: () => true } });
        assert(!wrapper.findAll('.dropdown-item').some(x => x.text() === 'Make Comprehensive'));
    });

    it('preserves calendar links, target, loading disable and Learn More action', async () => {
        wrapper = shallowMount({ ...TrainingSessionDetail, mounted() {} }, { props: { id: 1 }, global: { stubs: { ActionDropdown: false, BModal: true } } });
        await wrapper.setData({ trainingSession: { topic: {}, calendar_links: { Google: '/google', Apple: '/apple' } } });
        assert.deepStrictEqual(wrapper.findAll('a.dropdown-item').map(x => [x.text(), x.attributes('href'), x.attributes('target')]), [['Google', '/google', 'calendar-link'], ['Apple', '/apple', 'calendar-link']]);
        await wrapper.find('button.dropdown-item').trigger('click'); assert.strictEqual(wrapper.vm.showCalendarHelp, true);
        await wrapper.setData({ loading: true }); assert.strictEqual(dropdown().find('.dropdown-toggle').element.disabled, true);
    });

    it('hides the volunteer action menu and Notes tab without permission', () => {
        const restricted = { ...user, isAdmin: () => false, isAdminOrProgrammer: () => false, hasPermission: () => false };
        wrapper = shallowMount(VolunteerDetail, { props: { id: 7, initialVolunteer: volunteer }, global: {
            mocks: { $store: { state: { user: restricted }, getters: { getUser: restricted } } },
            stubs: { ActionDropdown: false, SectionTabs: false, BModal: true, NonVolunteer: true, OnlyThisVolunteer: true }
        } });
        assert.strictEqual(wrapper.findComponent(ActionDropdown).exists(), false);
        assert(!wrapper.findAll('[role="tab"]').some(tab => tab.text() === 'Notes'));
    });

    it('keeps inactive tab content mounted and supports value/input model replacement', async () => {
        wrapper = mount(SectionTabs, { props: { tabs: [{ key: 'a', title: 'A' }, { key: 'b', title: 'B' }], value: 1 },
            slots: { a: { data: () => ({ text: 'retained' }), template: '<input v-model="text">' }, b: '<p>Second</p>' }
        });
        assert.strictEqual(wrapper.findAll('[role="tab"]')[1].attributes('aria-selected'), 'true');
        const input = wrapper.find('input').element; await wrapper.find('input').setValue('Edited');
        await wrapper.findAll('[role="tab"]')[0].trigger('click');
        assert.deepStrictEqual(wrapper.emitted('input'), [[0]]);
        await wrapper.setProps({ value: 0 }); await wrapper.setProps({ value: 1 });
        assert.strictEqual(wrapper.find('input').element, input); assert.strictEqual(input.value, 'Edited');
        assert.strictEqual(wrapper.findAll('[role="tabpanel"]')[0].element.style.display, 'none');
    });

    it('supports vertical keyboard tabs, skips disabled tabs, and repairs a removed active tab', async () => {
        wrapper = mount(SectionTabs, { attachTo: document.body, props: { vertical: true, pills: true,
            tabs: [{ key: 'a', title: 'A' }, { key: 'b', title: 'B', disabled: true }, { key: 'c', title: 'C' }] } });
        await wrapper.find('[role="tab"]').trigger('keydown', { key: 'ArrowDown' });
        assert.strictEqual(document.activeElement.textContent, 'C');
        assert.strictEqual(wrapper.vm.activeKey, 'c');
        await wrapper.setProps({ tabs: [{ key: 'a', title: 'A' }] });
        assert.strictEqual(wrapper.vm.activeKey, 'a');
        const tab = wrapper.find('[role="tab"]'), panel = wrapper.find('[role="tabpanel"]');
        assert.strictEqual(tab.attributes('aria-controls'), panel.attributes('id'));
        assert.strictEqual(panel.attributes('aria-labelledby'), tab.attributes('id'));
    });

    it('preserves training tab persistence, badges and externally replaced selectedTab', async () => {
        localStorage.setItem('training-list-tab', '1');
        wrapper = shallowMount({ ...TrainingSessionList, mounted() {} }, { global: { stubs: { SectionTabs: false, BTable: true, BModal: true, ScreenInfo: true } } });
        assert.strictEqual(wrapper.findComponent(SectionTabs).vm.activeKey, 'past');
        assert(wrapper.findAll('[role="tab"]')[0].text().includes('Upcoming'));
        await wrapper.findAll('[role="tab"]')[0].trigger('click');
        assert.strictEqual(wrapper.vm.selectedTab, 0); assert.strictEqual(localStorage.getItem('training-list-tab'), '0');
        await wrapper.setData({ selectedTab: 1 }); assert.strictEqual(wrapper.findComponent(SectionTabs).vm.activeKey, 'past');
    });

    it('preserves conditional volunteer tab order and initial Summary tab', async () => {
        wrapper = shallowMount(VolunteerDetail, { props: { id: 7, initialVolunteer: volunteer }, global: { mocks: { $store: store },
            stubs: { SectionTabs: false, BModal: true, NonVolunteer: true, OnlyThisVolunteer: true } } });
        assert.deepStrictEqual(wrapper.findAll('[role="tab"]').map(x => x.text()), ['Summary', 'Attestations', 'Trainings', 'Documents', 'Survey Data', 'Notes']);
        assert.strictEqual(wrapper.findComponent(SectionTabs).vm.activeKey, 'summary');
        await wrapper.setData({ volunteer: { ...volunteer, isComprehensive: () => true } });
        assert.deepStrictEqual(wrapper.findAll('[role="tab"]').map(x => x.text()), ['Summary', 'Attestations', 'Trainings', 'Documents', 'Priorities', 'Survey Data', 'Notes']);
    });

    it('preserves read-only survey tab labels, vertical pills and all mounted data panes', () => {
        wrapper = shallowMount(SurveyResponses, { props: { volunteer: { application: {}, three_month: {}, six_month: {} } },
            global: { stubs: { SectionTabs: false, SurveyData: { template: '<div data-survey-pane />' }, NonVolunteer: true, OnlyThisVolunteer: true } } });
        assert.deepStrictEqual(wrapper.findAll('[role="tab"]').map(x => x.text()), ['Application', '3 Month Followup', '6 Month Followup']);
        assert.strictEqual(wrapper.find('[role="tablist"]').attributes('aria-orientation'), 'vertical');
        assert.strictEqual(wrapper.findAll('[data-survey-pane]').length, 3);
    });

    it('keeps demographic help initially collapsed and toggles native trigger ARIA', async () => {
        wrapper = mount({ ...DemographicInfo, mounted() {} }, { props: { volunteer: { ...volunteer, hasDemographicInfo: () => true } }, global: {
            mocks: { $store: store }, stubs: { BModal: Slot, QuestionBlock: Question, BFormInput: true }
        } });
        const trigger = wrapper.find('[aria-controls="race-ethnicity-info"]');
        assert.strictEqual(trigger.element.tagName, 'BUTTON'); assert.strictEqual(trigger.attributes('aria-expanded'), 'false');
        await trigger.trigger('click'); assert.strictEqual(trigger.attributes('aria-expanded'), 'true');
        assert(wrapper.find('#race-ethnicity-info').classes().includes('show'));
        await trigger.trigger('click'); assert(!wrapper.find('#race-ethnicity-info').classes().includes('show'));
    });

    it('keeps all calendar help sections initially expanded and independently toggleable', async () => {
        wrapper = shallowMount({ ...TrainingSessionDetail, mounted() {} }, { props: { id: 1 }, global: { stubs: { BModal: Slot, BModalBody: Slot } } });
        const triggers = wrapper.findAll('[aria-controls^="collapse-"]');
        assert.strictEqual(triggers.length, 3);
        triggers.forEach(x => assert.strictEqual(x.attributes('aria-expanded'), 'true'));
        await triggers[1].trigger('click');
        assert.strictEqual(triggers[1].attributes('aria-expanded'), 'false');
        assert.strictEqual(triggers[0].attributes('aria-expanded'), 'true');
        assert(!wrapper.find('#collapse-apple-outlook').classes().includes('show'));
    });

    it('compiles each unchanged mail-condition branch with native root-owned collapse state', async () => {
        const source = fs.readFileSync('resources/views/partials/no-mail.blade.php', 'utf8');
        const branches = [...source.matchAll(/@if[^\n]*\n([\s\S]*?)@endif/g)];
        assert.strictEqual(branches.length, 3);
        for (const branch of branches) {
            wrapper = mount({ template: branch[1], data: () => ({ noMailExpanded: false }) });
            const trigger = wrapper.find('button');
            assert.strictEqual(trigger.attributes('aria-controls'), 'no-mail-collapse');
            assert.strictEqual(trigger.attributes('aria-expanded'), 'false');
            await trigger.trigger('click'); assert(wrapper.find('#no-mail-collapse').classes().includes('show'));
            wrapper.unmount(); wrapper = null;
        }
    });
});
