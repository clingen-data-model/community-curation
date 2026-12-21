import assert from 'assert';
import fs from 'fs';
import path from 'path';
import { mount, config } from '@vue/test-utils';
import CcdbRemoteTable from './CcdbRemoteTable.vue';
import CcdbModal from './CcdbModal.vue';
import loadVolunteers from './volunteer-loader';
import getPageOfVolunteers from '../../resources/js/resources/volunteers/get_page_of_volunteers';

const waitFor = async predicate => {
    for (let i = 0; i < 80; i++) {
        if (predicate()) return;
        await new Promise(resolve => setTimeout(resolve, 10));
    }
    assert.fail('Contract did not settle');
};
const settle = () => new Promise(resolve => setImmediate(resolve));
config.global.config.errorHandler = error => { console.error(error); throw error; };

describe('CCDB isolated native Vue 3 UI contracts', () => {
    let wrapper;
    afterEach(() => { if (wrapper) wrapper.unmount(); wrapper = null; delete window.axios; });

    for (const activity of [-1, 2]) {
        it(`matches the actual VolunteerIndex request and callback data for activity ${activity}`, async () => {
            const urls = [];
            const response = { data: { data: [{ id: 42, name: 'Curator' }], meta: { total: 73 } } };
            window.axios = { get: url => { urls.push(url); return Promise.resolve(response); } };
            const source = fs.readFileSync(path.resolve('../../resources/js/components/volunteers/VolunteerIndex.vue'), 'utf8').replace(/\r\n/g, '\n');
            const match = source.match(/volunteerProvider\s*\(context, callback\)\s*\{([\s\S]*?)\n\s*\},\n\s*handleSortChanged/);
            assert.ok(match, 'Actual provider method must remain identifiable');
            // Execute the existing method body; do not reimplement the comparison baseline.
            const original = new Function('getPageOfVolunteers', `return function(context, callback) {${match[1]}\n}`)(getPageOfVolunteers);
            const context = { currentPage: 3, perPage: 25, sortBy: 'last_name', sortDesc: true,
                filter: { searchTerm: 'A & B', curation_activity_id: activity, curation_group_id: null } };
            const state = { filters: context.filter, totalRows: 0 };
            const rows = await new Promise(resolve => original.call(state, { ...context, filter: { ...context.filter } }, resolve));
            const result = await loadVolunteers(context);
            const params = url => [...new URL(url, 'http://localhost').searchParams.entries()].sort();
            assert.strictEqual(urls[0].split('?')[0], '/api/volunteers');
            assert.strictEqual(urls[1].split('?')[0], '/api/volunteers');
            assert.deepStrictEqual(params(urls[0]), params(urls[1]));
            assert.deepStrictEqual(result, { rows, total: state.totalRows });
            assert.strictEqual(result.total, 73);
        });
    }

    it('loads remote rows, metadata, cells/formatters, sort, pagination, filters and refresh', async () => {
        const calls = [];
        let release;
        const load = context => { calls.push(context); return new Promise(resolve => { release = resolve; }); };
        wrapper = mount({
            components: { CcdbRemoteTable },
            data: () => ({ query: { page: 1, perPage: 1, sortBy: 'name', sortDesc: false, filter: {} }, busy: false, total: 0 }),
            methods: { load },
            template: `<CcdbRemoteTable ref="table" v-model:query="query" :load="load"
                :fields="[{key: 'name', sortable: true, formatter: value => value.toUpperCase()}]"
                @busy="busy = $event" @total="total = $event">
                <template #cell-name="{row, value}"><a :href="'/volunteers/' + row.id">{{value}}</a></template>
            </CcdbRemoteTable>`
        });
        await waitFor(() => calls.length === 1);
        assert.strictEqual(wrapper.vm.busy, true);
        release({ rows: [{ id: 42, name: 'Curator' }], total: 3 });
        await waitFor(() => !wrapper.vm.busy);
        assert.strictEqual(wrapper.vm.total, 3);
        assert.strictEqual(wrapper.find('td a').text(), 'CURATOR');
        assert.strictEqual(wrapper.find('td a').attributes('href'), '/volunteers/42');
        await wrapper.find('th').trigger('click');
        await waitFor(() => calls.length === 2);
        assert.strictEqual(calls[1].sortDesc, true);
        assert.strictEqual(wrapper.vm.query.sortDesc, true);
        release({ rows: [{ id: 43, name: 'Sorted' }], total: 3 });
        await waitFor(() => !wrapper.vm.busy);
        const pageTwo = wrapper.findAll('button').find(button => button.text() === '2');
        assert.ok(pageTwo);
        await pageTwo.trigger('click');
        await waitFor(() => calls.length === 3);
        assert.strictEqual(calls[2].currentPage, 2);
        release({ rows: [{ id: 44, name: 'Page two' }], total: 3 });
        await waitFor(() => !wrapper.vm.busy);
        wrapper.vm.query = { ...wrapper.vm.query, page: 1, filter: { searchTerm: 'Needle' } };
        await waitFor(() => calls.length >= 4);
        assert.deepStrictEqual(calls.at(-1).filter, { searchTerm: 'Needle' });
        assert.strictEqual(calls.at(-1).currentPage, 1);
        release({ rows: [{ id: 45, name: 'Needle' }], total: 1 });
        await waitFor(() => !wrapper.vm.busy);
        const count = calls.length;
        wrapper.vm.$refs.table.refresh();
        await waitFor(() => calls.length === count + 1);
        release({ rows: [{ id: 46, name: 'Refreshed' }], total: 1 });
        await waitFor(() => wrapper.text().includes('REFRESHED'));
    });

    it('reports provider failure and clears busy without claiming a successful result', async () => {
        const error = new Error('Unavailable');
        wrapper = mount(CcdbRemoteTable, { props: {
            query: { page: 1, perPage: 10, sortBy: 'id', sortDesc: false, filter: {} },
            fields: [{ key: 'id' }], load: () => Promise.reject(error)
        } });
        await waitFor(() => wrapper.emitted('load-error'));
        await waitFor(() => wrapper.emitted('busy').at(-1)[0] === false);
        assert.strictEqual(wrapper.emitted('load-error')[0][0], error);
        assert.strictEqual(wrapper.emitted('total'), undefined);
    });

    it('discards stale metadata as well as stale rows after a filter change', async () => {
        const pending = [];
        wrapper = mount(CcdbRemoteTable, { props: {
            query: { page: 1, perPage: 10, sortBy: 'id', sortDesc: false, filter: {} },
            fields: [{ key: 'id' }], load: () => new Promise(resolve => pending.push(resolve))
        } });
        await waitFor(() => pending.length === 1);
        await wrapper.setProps({ query: { ...wrapper.props('query'), filter: { searchTerm: 'new' } } });
        await waitFor(() => pending.length === 2);
        pending[1]({ rows: [{ id: 99 }], total: 1 });
        await waitFor(() => wrapper.text().includes('99'));
        pending[0]({ rows: [{ id: 42 }], total: 100 });
        await settle();
        assert.deepStrictEqual(wrapper.emitted('total'), [[1]]);
        assert.strictEqual(wrapper.find('td').text(), '99');
    });

    function modalHost() {
        return mount({
            components: { CcdbModal },
            data: () => ({ open: false, name: '', busy: false, decisions: [], lifecycle: [] }),
            methods: { confirm(event) { event.preventDefault(); this.decisions.push(event.reason); this.busy = true; } },
            template: `<div><button id="launch" @click="open = true">Add Document</button>
                <CcdbModal ref="modal" v-model:open="open" title="Upload a Document" confirm-label="Upload" :busy="busy"
                    @confirm="confirm" @cancel="decisions.push($event.reason)" @opening="lifecycle.push('opening')"
                    @opened="lifecycle.push('opened')" @closed="lifecycle.push('closed')">
                    <label for="document-name">Name</label><input id="document-name" v-model="name">
                    <input type="file" aria-label="File">
                </CcdbModal></div>`
        }, { attachTo: document.body, global: { stubs: { transition: false } } });
    }

    it('keeps an async upload confirmation open, supports explicit completion and repeated cancel', async () => {
        wrapper = modalHost();
        await wrapper.find('#launch').trigger('click');
        await waitFor(() => wrapper.vm.lifecycle.includes('opened'));
        const input = document.querySelector('#document-name');
        assert.ok(document.querySelector('.modal input[type="file"]'));
        input.value = 'Existing document'; input.dispatchEvent(new Event('input', { bubbles: true }));
        assert.strictEqual(wrapper.vm.name, 'Existing document');
        document.querySelector('.modal-footer .btn-primary').click();
        await settle();
        assert.deepStrictEqual(wrapper.vm.decisions, ['confirm']);
        assert.strictEqual(wrapper.vm.open, true);
        assert.strictEqual(document.querySelector('.modal-footer .btn-primary').disabled, true);
        wrapper.vm.busy = false; wrapper.vm.open = false;
        await waitFor(() => wrapper.vm.lifecycle.includes('closed'));
        await wrapper.find('#launch').trigger('click');
        await waitFor(() => wrapper.vm.lifecycle.filter(value => value === 'opened').length === 2);
        document.querySelector('.modal-footer .btn-secondary').click();
        await waitFor(() => wrapper.vm.open === false);
        assert.ok(wrapper.vm.decisions.includes('cancel'));
        assert.ok(!wrapper.vm.decisions.includes('programmatic'));
    });

    it('handles Escape and backdrop dismissals without changing nested input values', async () => {
        wrapper = modalHost();
        wrapper.vm.name = 'Keep';
        await wrapper.find('#launch').trigger('click');
        await waitFor(() => wrapper.vm.lifecycle.includes('opened'));
        document.querySelector('#document-name').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        await waitFor(() => !wrapper.vm.open);
        assert.ok(wrapper.vm.decisions.includes('escape'));
        await waitFor(() => wrapper.vm.lifecycle.includes('closed'));
        await wrapper.find('#launch').trigger('click');
        await waitFor(() => wrapper.vm.lifecycle.filter(value => value === 'opened').length === 2);
        document.querySelector('.modal').dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0 }));
        await waitFor(() => !wrapper.vm.open);
        assert.ok(wrapper.vm.decisions.includes('backdrop'));
        assert.strictEqual(wrapper.vm.name, 'Keep');
    });
});
