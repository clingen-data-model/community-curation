import assert from 'assert';
import Vuex from 'vuex';
import { mount } from '@vue/test-utils';
import User from '../../resources/js/user';
import UserCan from '../../resources/js/components/UserCan.vue';

describe('UserCan permission contract', () => {
    it('hides unloaded/unauthorized users and reacts to a permitted current user', async () => {
        const store = new Vuex.Store({
            state: { user: new User() },
            getters: { getUser: state => state.user },
            mutations: { setUser: (state, value) => { state.user = new User(value); } }
        });
        const wrapper = mount(UserCan, {
            global: { plugins: [store] }, props: { permission: 'manage-volunteers' },
            slots: { default: '<button>Protected action</button>' }
        });
        try {
            assert.strictEqual(wrapper.find('button').exists(), false);
            store.commit('setUser', { permissions: [{ name: 'manage-volunteers' }], roles: [] });
            await wrapper.vm.$nextTick();
            assert.strictEqual(wrapper.find('button').text(), 'Protected action');
            store.commit('setUser', { permissions: [], roles: [] });
            await wrapper.vm.$nextTick();
            assert.strictEqual(wrapper.find('button').exists(), false);
        } finally { wrapper.unmount(); }
    });
});
