import assert from 'assert';
import { mount } from '@vue/test-utils';
import CurationGroupList from '../../resources/js/components/curation_groups/CurationGroupList.vue';

const TableStub = {
    name: 'TableBoundary',
    props: ['fields', 'items', 'sortBy', 'sortDesc', 'noLocalSorting', 'showEmpty', 'filter', 'currentPage'],
    template: '<div data-test="table" />'
};
const PaginationStub = {
    name: 'PaginationBoundary',
    props: ['size', 'hideGotoEndButtons', 'totalRows', 'perPage', 'value'],
    template: '<div data-test="pagination" />'
};

describe('native curation group list card shell', () => {
    let wrapper;
    beforeEach(() => {
        // No CardPlugin or BCard. Do not invoke the provider or mount table/pagination internals.
        wrapper = mount(CurationGroupList, { global: {
            stubs: { BTable: TableStub, BPagination: PaginationStub }
        } });
    });
    afterEach(() => wrapper.unmount());

    it('preserves the native heading, labelled search and control order without CardPlugin', () => {
        assert.strictEqual(wrapper.element.tagName, 'DIV');
        const card = wrapper.find('.card');
        const body = card.find('.card-body');
        for (const element of [card, body]) {
            assert.strictEqual(element.element.tagName, 'DIV');
            assert.strictEqual(element.attributes('role'), undefined);
        }
        assert.strictEqual(card.element.children.length, 1);
        assert.strictEqual(body.find('h4.card-title').text(), 'Curation Groups');
        assert.deepStrictEqual(Array.from(body.element.children).map(element =>
            element.getAttribute('data-test') || element.className), [
            'card-title', 'd-flex justify-content-between mb-2 p-0 filter-row',
            'table', 'd-flex justify-content-between mb-2 p-0 filter-row'
        ]);
        assert.strictEqual(body.find('label[for="filter-input"]').text(), 'Search:');
        const input = body.find('#filter-input');
        assert.strictEqual(input.attributes('type'), 'text');
        assert.strictEqual(input.attributes('placeholder'), 'filter rows');
        assert.strictEqual(input.attributes('class'), 'form-control form-control-sm');
        assert.strictEqual(wrapper.findAllComponents(PaginationStub).length, 2);
        assert.ok(!wrapper.find('b-card').exists());
    });

    it('retains provider, filter, sort and page bindings across state changes', async () => {
        const table = wrapper.findComponent(TableStub);
        const checkBoundaries = () => {
            assert.strictEqual(table.props('items'), wrapper.vm.groupProvider);
            assert.strictEqual(table.props('fields'), wrapper.vm.fields);
            assert.strictEqual(table.props('filter'), wrapper.vm.filters);
            assert.strictEqual(table.props('sortBy'), wrapper.vm.sortKey);
            assert.strictEqual(table.props('sortDesc'), wrapper.vm.sortDesc);
            assert.strictEqual(table.props('currentPage'), wrapper.vm.currentPage);
            assert.strictEqual(table.props('noLocalSorting'), true);
            assert.strictEqual(table.props('showEmpty'), true);
            for (const page of wrapper.findAllComponents(PaginationStub)) {
                assert.strictEqual(page.props('value'), wrapper.vm.currentPage);
                assert.strictEqual(page.props('perPage'), 25);
                assert.strictEqual(page.props('totalRows'), wrapper.vm.totalRows);
                assert.strictEqual(page.props('size'), 'sm');
                assert.strictEqual(page.props('hideGotoEndButtons'), '');
                assert.strictEqual(page.attributes('class'), 'pl-3 mb-0');
            }
        };
        assert.strictEqual(wrapper.vm.currentPage, 1);
        assert.strictEqual(wrapper.vm.sortKey, 'curation_groups.name');
        assert.strictEqual(wrapper.vm.sortDesc, false);
        assert.strictEqual(wrapper.vm.filters.searchTerm, null);
        checkBoundaries();
        await wrapper.find('#filter-input').setValue('Gene curation');
        await wrapper.setData({ currentPage: 3, totalRows: 80, sortKey: 'name', sortDesc: true });
        assert.strictEqual(wrapper.vm.filters.searchTerm, 'Gene curation');
        checkBoundaries();
    });
});
