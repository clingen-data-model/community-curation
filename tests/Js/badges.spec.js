import assert from 'assert';
import { shallowMount } from '@vue/test-utils';
import TrainingSessionList from '../../resources/js/components/training_sessions/TrainingSessionList.vue';
import AssignmentCard from '../../resources/js/components/volunteers/partials/AssignmentCard.vue';
import UserAptitudeCollection from '../../resources/js/collections/user_aptitude_collection';

describe('native Bootstrap 4 badges', () => {
    let wrapper;
    afterEach(() => { if (wrapper) wrapper.unmount(); });

    function trainingList() {
        // Exercise the actual render/data contract; omit the unrelated mounted HTTP/popstate hook.
        // Render tab titles only, so no table, editor or modal internals are mounted.
        return shallowMount({ ...TrainingSessionList, mounted: [] }, { global: { stubs: {
            SectionTabs: { template: '<section><header><slot name="title-upcoming" /></header><header><slot name="title-past" /></header></section>' },
            'b-modal': true, 'b-table': true, 'screen-info': true
        } } });
    }

    function assertBadge(badge, text, variant) {
        assert.strictEqual(badge.element.tagName, 'SPAN');
        assert.strictEqual(badge.text(), text);
        assert.ok(badge.classes().includes('badge'));
        assert.ok(badge.classes().includes(`badge-${variant}`));
        assert.strictEqual(badge.attributes('role'), undefined);
        assert.strictEqual(badge.attributes('aria-hidden'), undefined);
    }

    it('keeps upcoming and past counts in their tab titles with light styling and spacing', async () => {
        wrapper = trainingList();
        await wrapper.setData({ sessions: [{ id: 1 }, { id: 2 }], pastSessions: [{ id: 3 }] });
        const headers = wrapper.findAll('header');
        assert.match(headers[0].text(), /Upcoming\s+2/);
        assert.match(headers[1].text(), /Past\s+1/);
        for (const [index, count] of ['2', '1'].entries()) {
            const badge = headers[index].find('.badge');
            assertBadge(badge, count, 'light');
            assert.ok(badge.classes().includes('ml-1'));
        }
        await wrapper.setData({ sessions: [{ id: 1 }], pastSessions: [{ id: 2 }, { id: 3 }] });
        assertBadge(headers[0].find('.badge'), '1', 'light');
        assertBadge(headers[1].find('.badge'), '2', 'light');
    });

    it('renders both zero counts instead of hiding empty-list badges', async () => {
        wrapper = trainingList();
        const badges = wrapper.findAll('.badge');
        assert.strictEqual(badges.length, 2);
        for (const badge of badges) {
            assertBadge(badge, '0', 'light');
            assert.strictEqual(badge.isVisible(), true);
        }
        await wrapper.setData({ sessions: [{ id: 1 }] });
        await wrapper.setData({ sessions: [] });
        assertBadge(wrapper.find('.badge'), '0', 'light');
    });

    function volunteer(status, assignmentStatus) {
        return {
            volunteer_type: { name: 'comprehensive' }, volunteer_status: { name: status },
            isComprehensive: () => true,
            assignments: assignmentStatus ? [{ id: 10, curation_activity_id: 1,
                assignable: { name: 'Gene curation' }, status: { name: assignmentStatus },
                user_aptitudes: new UserAptitudeCollection()
            }] : []
        };
    }

    function assignmentCard(value) {
        return shallowMount(AssignmentCard, { props: { volunteer: value }, global: {
            mocks: { $store: { state: {
                user: { isAdminOrProgrammer: () => false },
                configs: { volunteers: { statuses: { retired: 7 } } }
            } } },
            stubs: { 'only-volunteer': true, 'non-volunteer': true, 'b-modal': true, 'assignment-form': true }
        } });
    }

    it('updates volunteer and assignment status text while retaining the default secondary variant', async () => {
        wrapper = assignmentCard(volunteer('active', 'trained'));
        assertBadge(wrapper.find('h4 .badge'), 'active', 'secondary');
        assertBadge(wrapper.find('tbody .badge'), 'trained', 'secondary');
        await wrapper.setProps({ volunteer: volunteer('retired', 'retired') });
        assertBadge(wrapper.find('h4 .badge'), 'retired', 'secondary');
        assertBadge(wrapper.find('tbody .badge'), 'retired', 'secondary');
        assert.strictEqual(wrapper.find('tbody strong').text(), 'Gene curation');
    });

    it('keeps the volunteer status without inventing an assignment badge when assignments are empty', () => {
        wrapper = assignmentCard(volunteer('applied'));
        assert.strictEqual(wrapper.findAll('.badge').length, 1);
        assertBadge(wrapper.find('h4 .badge'), 'applied', 'secondary');
        assert.strictEqual(wrapper.find('tbody').exists(), false);
    });
});
