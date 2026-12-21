import assert from 'assert';
import axios from 'axios';
import { shallowMount } from '@vue/test-utils';
import VolunteerIndex from '../../resources/js/components/volunteers/VolunteerIndex.vue';

const settle = () => new Promise(resolve => setImmediate(resolve));

describe('VolunteerIndex provider contract', () => {
    let wrapper, client, requests, reply, previousAxios;
    beforeEach(async () => {
        localStorage.clear();
        requests = [];
        reply = config => ({ data: [], meta: { total: 0 } });
        client = axios.create({ adapter: config => {
            requests.push(config);
            return Promise.resolve().then(() => ({
                data: reply(config), status: 200, statusText: 'OK', headers: {}, config
            }));
        } });
        previousAxios = window.axios;
        window.axios = client;
        wrapper = shallowMount(VolunteerIndex, {
            global: { stubs: {
                'b-table': { template: '<div />', data: () => ({ refreshes: 0 }),
                    methods: { refresh() { this.refreshes++; } } },
                'b-form-input': true, 'b-pagination': true, 'b-modal': true,
                'screen-info': true, 'assignment-form': true
            },
            mocks: { $store: { getters: { getUser: { hasPermission: () => false } } } },
            }
        });
        await settle();
        requests.length = 0;
    });
    afterEach(() => {
        if (wrapper) wrapper.unmount();
        window.axios = previousAxios;
        localStorage.clear();
    });

    it('sends sorting, pagination and filters, requests priorities and passes rows/meta to the table', async () => {
        const rows = [{ id: 42, name: 'Test volunteer' }];
        reply = () => ({ data: rows, meta: { total: 73 } });
        const result = await new Promise(resolve => wrapper.vm.volunteerProvider({
            currentPage: 3, perPage: 25, sortBy: 'last_name', sortDesc: true,
            filter: { searchTerm: 'A & B', volunteer_status_id: 2, curation_activity_id: -1, curation_group_id: null }
        }, resolve));
        const query = new URL(requests[0].url, 'http://localhost').searchParams;
        assert.strictEqual(query.get('page'), '3');
        assert.strictEqual(query.get('perPage'), '25');
        assert.strictEqual(query.get('sortBy'), 'last_name');
        assert.strictEqual(query.get('sortDesc'), 'true');
        assert.strictEqual(query.get('searchTerm'), 'A & B');
        assert.strictEqual(query.get('volunteer_status_id'), '2');
        assert.strictEqual(query.get('curation_activity_id'), '-1');
        assert.strictEqual(query.has('curation_group_id'), false);
        assert.strictEqual(query.get('highest_ed'), '1');
        assert.deepStrictEqual(query.getAll('with[]'), ['priorities', 'priorities.curationActivity', 'priorities.curationGroup']);
        assert.deepStrictEqual(result, rows);
        assert.strictEqual(wrapper.vm.totalRows, 73);
    });

    it('uses page one by default, preserves ascending sort and omits priorities for assigned lists', async () => {
        wrapper.vm.filters.curation_activity_id = 2;
        await new Promise(resolve => wrapper.vm.volunteerProvider({ sortBy: 'id', sortDesc: false, filter: {} }, resolve));
        const query = new URL(requests[0].url, 'http://localhost').searchParams;
        assert.strictEqual(query.get('page'), '1');
        assert.strictEqual(query.get('sortDesc'), 'false');
        assert.strictEqual(query.has('with[]'), false);
        wrapper.vm.currentPage = 4;
        wrapper.vm.handleSortChanged();
        assert.strictEqual(wrapper.vm.currentPage, 1);
    });

    it('characterizes HTTP rejection: no callback, unchanged total and no returned promise', async () => {
        const failure = new Error('mock HTTP 500');
        reply = () => { throw failure; };
        wrapper.vm.totalRows = 73;
        let callbackCalled = false;
        let providerPromise;
        // Observe the real Axios request's continuation, preventing an unhandled rejection
        // from terminating Node. The component itself still has no rejection handler.
        window.axios = { get: (...args) => ({ then: onSuccess => {
            providerPromise = client.get(...args).then(onSuccess);
            providerPromise.catch(() => {});
            return providerPromise;
        } }) };
        const returned = wrapper.vm.volunteerProvider({ filter: {} }, () => { callbackCalled = true; });
        assert.strictEqual(returned, undefined);
        await providerPromise.then(() => assert.fail('expected HTTP failure'), error => assert.strictEqual(error, failure));
        assert.strictEqual(callbackCalled, false);
        assert.strictEqual(wrapper.vm.totalRows, 73);
    });

    it('refreshes the table and reloads the current volunteer after assignment save', async () => {
        wrapper.vm.currentVolunteer = { id: 42 };
        reply = () => ({ data: { id: 42, name: 'Reloaded volunteer', assignments: [], priorities: [] } });
        await wrapper.vm.updateCurrentVolunteer();
        assert.strictEqual(wrapper.vm.$refs.volunteersTable.refreshes, 1);
        assert.strictEqual(requests[0].url, '/api/volunteers/42');
        assert.strictEqual(wrapper.vm.currentVolunteer.name, 'Reloaded volunteer');
    });
});
