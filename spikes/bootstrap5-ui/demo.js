import { createApp } from 'vue';
import CcdbRemoteTable from './CcdbRemoteTable.vue';
import CcdbModal from './CcdbModal.vue';

// Deliberately separate document, native Vue runtime and fake data. No CCDB route or API writes.
const people = Array.from({ length: 26 }, (_, index) => ({ id: index + 1, name: `Volunteer ${index + 1}` }));
createApp({
    components: { CcdbRemoteTable, CcdbModal },
    data: () => ({
        query: { page: 1, perPage: 5, sortBy: 'name', sortDesc: false, filter: {} },
        busy: false, total: 0, open: false, name: '', status: '', lifecycle: []
    }),
    methods: {
        async load(context) {
            await new Promise(resolve => setTimeout(resolve, 200));
            const rows = people.filter(row => row.name.toLowerCase().includes((context.filter.searchTerm || '').toLowerCase()));
            rows.sort((a, b) => (context.sortDesc ? -1 : 1) * a[context.sortBy || 'id'].toString().localeCompare(b[context.sortBy || 'id'].toString()));
            return { rows: rows.slice((context.currentPage - 1) * context.perPage, context.currentPage * context.perPage), total: rows.length };
        },
        filter(event) { this.query = { ...this.query, page: 1, filter: { searchTerm: event.target.value } }; },
        confirm(event) {
            event.preventDefault();
            this.status = 'Simulated save complete';
            this.open = false;
        }
    },
    template: `<div>
        <h1>Volunteer table and document modal spike</h1>
        <p>Isolated Bootstrap 5 prototype with fake data. Existing CCDB pages are unchanged.</p>
        <label for="search">Filter volunteers</label><input id="search" class="form-control mb-3" @input="filter">
        <p role="status">{{busy ? 'Loading…' : total + ' results'}}</p>
        <CcdbRemoteTable ref="table" v-model:query="query" :load="load" :fields="[{key: 'name', sortable: true}]" @busy="busy = $event" @total="total = $event">
            <template #cell-name="{row,value}"><strong :title="'Volunteer ' + row.id">{{value}}</strong></template>
        </CcdbRemoteTable>
        <button class="btn btn-secondary me-2" @click="$refs.table.refresh()">Refresh</button>
        <button class="btn btn-primary" @click="open = true">Add Document</button>
        <CcdbModal v-model:open="open" title="Upload a Document" confirm-label="Upload" @confirm="confirm"
            @cancel="status = 'Canceled: ' + $event.reason" @opened="lifecycle.push('opened')" @closed="lifecycle.push('closed')">
            <label for="name">Document name</label><input id="name" class="form-control" v-model="name">
            <label for="file">File (not uploaded)</label><input id="file" type="file" class="form-control">
        </CcdbModal>
        <p role="status">{{status}}</p><p>Lifecycle: {{lifecycle.join(', ')}}</p>
    </div>`
}).mount('#spike');
