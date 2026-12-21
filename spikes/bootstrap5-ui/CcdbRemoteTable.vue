<template>
    <section>
        <BTable ref="table" :provider="provide" :fields="nativeFields" :current-page="query.page"
            :per-page="query.perPage" :sort-by="nativeSort" :filter="filterKey"
            @update:sort-by="sortChanged" @update:busy="$emit('busy', $event)" striped>
            <template v-for="field in fields" :key="field.key" #[`cell(${field.key})`]="cell">
                <slot :name="`cell-${field.key}`" :row="cell.item" :value="cell.value" :index="cell.index">
                    {{ cell.value }}
                </slot>
            </template>
        </BTable>
        <BPagination :model-value="query.page" :per-page="query.perPage" :total-rows="total"
            @update:model-value="change({ page: Number($event) })" aria-label="Results pages" />
    </section>
</template>
<script>
import { BTable } from 'bootstrap-vue-next/components/BTable';
import { BPagination } from 'bootstrap-vue-next/components/BPagination';

export default {
    components: { BTable, BPagination },
    props: {
        query: { type: Object, required: true },
        fields: { type: Array, required: true },
        load: { type: Function, required: true }
    },
    emits: ['update:query', 'busy', 'total', 'load-error'],
    data: () => ({ total: 0 }),
    computed: {
        nativeFields() {
            return this.fields.map(field => ({ key: field.key, label: field.label, sortable: field.sortable,
                formatter: typeof field.formatter === 'function'
                ? ({ value, key, item }) => field.formatter(value, key, item) : undefined }));
        },
        nativeSort() { return this.query.sortBy ? [{ key: this.query.sortBy, order: this.query.sortDesc ? 'desc' : 'asc' }] : []; },
        filterKey() { return JSON.stringify(this.query.filter); }
    },
    methods: {
        change(patch) { this.$emit('update:query', { ...this.query, ...patch }); },
        sortChanged(sort) {
            const first = sort && sort[0];
            this.change({ page: 1, sortBy: first ? first.key : null, sortDesc: !!first && first.order === 'desc' });
        },
        async provide(context) {
            try {
                const first = context.sortBy && context.sortBy[0];
                const result = await this.load({
                    currentPage: context.currentPage, perPage: context.perPage,
                    sortBy: first ? first.key : null, sortDesc: !!first && first.order === 'desc',
                    filter: { ...this.query.filter }
                });
                if (context.signal && context.signal.aborted) return [];
                this.total = result.total;
                this.$emit('total', result.total);
                return result.rows;
            } catch (error) {
                if (context.signal && context.signal.aborted) return [];
                this.$emit('load-error', error);
                return [];
            }
        },
        refresh() { return this.$refs.table.refresh(); }
    }
};
</script>
