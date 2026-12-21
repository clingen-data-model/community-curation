import assert from 'assert';
import { mount } from '@vue/test-utils';
import NotesList from '../../resources/js/components/notes/NotesList.vue';

const ModalStub = {
    name: 'ModalBoundary', props: ['value', 'title', 'hideFooter'],
    template: '<div data-test="modal"><slot /></div>'
};
const FormStub = {
    name: 'NoteFormBoundary', props: ['note', 'notableType', 'notableId'],
    template: '<div data-test="note-form" />'
};
const notes = () => [
    { id: 1, content: 'First <note> & details', created_at: '2024-01-15T10:30:00', creator: { name: 'Alice' } },
    { id: 2, content: 'Second note', created_at: '2024-02-20T15:45:00', creator: { name: 'Bob' } }
];

describe('native notes list card shell', () => {
    let wrapper;
    beforeEach(() => {
        // Start populated to avoid the existing mounted fetch; no CardPlugin/BCard.
        wrapper = mount(NotesList, { props: {
            initialNotes: notes(), notableType: 'App\\CurationGroup', notableId: 7
        }, global: { stubs: {
            BModal: ModalStub, NoteForm: FormStub
        } } });
    });
    afterEach(() => wrapper.unmount());

    it('renders one native body-only card per note with unchanged content, metadata and controls', () => {
        const cards = wrapper.findAll('ul.list-unstyled > li.mb-2 > .card');
        assert.strictEqual(cards.length, 2);
        const metadata = ['created on 2024-01-15 10:30 am by Alice', 'created on 2024-02-20 03:45 pm by Bob'];
        cards.forEach((card, index) => {
            assert.strictEqual(card.element.tagName, 'DIV');
            assert.strictEqual(card.element.children.length, 1);
            const body = card.find('.card-body');
            assert.strictEqual(body.element.tagName, 'DIV');
            assert.strictEqual(card.attributes('role'), undefined);
            assert.strictEqual(body.attributes('role'), undefined);
            assert.strictEqual(body.find('p.lead').text(), notes()[index].content);
            assert.ok(body.text().includes(metadata[index]));
            const actions = body.find('.float-right.ml-3').findAll('button');
            assert.strictEqual(actions.length, 2);
            for (const button of actions) {
                assert.strictEqual(button.attributes('class'), 'btn btn-default border btn-sm');
                assert.strictEqual(button.element.tabIndex, 0);
                assert.strictEqual(button.element.disabled, false);
            }
            assert.ok(actions[0].find('svg[data-icon="pencil"]').exists());
            assert.ok(actions[1].find('svg[data-icon="trash"]').exists());
        });
        assert.ok(!wrapper.find('b-card').exists());
    });

    it('preserves keyed node identity, order and reactive text through list replacement and mutation', async () => {
        const originalRows = wrapper.findAll('li').map(row => row.element);
        const next = notes().reverse();
        next[0].content = 'Updated second note';
        await wrapper.setProps({ initialNotes: next });
        assert.deepStrictEqual(wrapper.findAll('p.lead').map(p => p.text()), ['Updated second note', 'First <note> & details']);
        assert.strictEqual(wrapper.findAll('li')[0].element, originalRows[1]);
        assert.strictEqual(wrapper.findAll('li')[1].element, originalRows[0]);
        wrapper.vm.notes.push({ ...notes()[0], id: 3, content: 'Third note' });
        await wrapper.vm.$nextTick();
        assert.strictEqual(wrapper.findAll('.card').length, 3);
        wrapper.vm.notes.splice(1, 1);
        wrapper.vm.notes[0].content = 'Reactive edit';
        await wrapper.vm.$nextTick();
        assert.deepStrictEqual(wrapper.findAll('p.lead').map(p => p.text()), ['Reactive edit', 'Third note']);
        assert.strictEqual(wrapper.findAll('li')[0].element, originalRows[1]);
    });

    it('keeps edit/delete triggers and modal/form bindings wired without running delete requests', async () => {
        const actions = wrapper.findAll('.card')[1].findAll('button');
        await actions[0].trigger('click');
        const form = wrapper.findComponent(FormStub);
        const modal = wrapper.findComponent(ModalStub);
        assert.strictEqual(form.props('note'), wrapper.vm.notes[1]);
        assert.strictEqual(form.props('notableType'), 'App\\CurationGroup');
        assert.strictEqual(form.props('notableId'), 7);
        assert.strictEqual(modal.props('value'), true);
        assert.strictEqual(modal.props('title'), 'Add a new note');
        form.vm.$emit('canceled');
        await wrapper.vm.$nextTick();
        assert.strictEqual(modal.props('value'), false);
        let deleted;
        wrapper.vm.deleteNote = note => { deleted = note; };
        await actions[1].trigger('click');
        assert.strictEqual(deleted, wrapper.vm.notes[1]);
        const updated = { ...notes()[0], content: 'Saved event payload' };
        form.vm.$emit('saved', updated);
        await wrapper.vm.$nextTick();
        assert.strictEqual(wrapper.find('p.lead').text(), updated.content);
        await wrapper.find('.clearfix button').trigger('click');
        assert.strictEqual(modal.props('value'), true);
        assert.deepStrictEqual(form.props('note'), {});
    });

    it('retains loading and empty states with no cards and the empty-state create control', async () => {
        await wrapper.setProps({ initialNotes: [] });
        await wrapper.setData({ loading: true });
        assert.strictEqual(wrapper.findAll('.card').length, 0);
        assert.strictEqual(wrapper.find('.alert').text(), 'Loading notes...');
        assert.ok(!wrapper.find('.alert button').exists());
        await wrapper.setData({ loading: false });
        assert.strictEqual(wrapper.findAll('.card').length, 0);
        assert.strictEqual(wrapper.find('.alert').text(), 'There not any notes for this entry. Add one');
        await wrapper.find('.alert button').trigger('click');
        assert.strictEqual(wrapper.findComponent(ModalStub).props('value'), true);
        assert.deepStrictEqual(wrapper.findComponent(FormStub).props('note'), {});
    });
});
