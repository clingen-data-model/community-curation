import assert from 'assert';
import fs from 'fs';
import path from 'path';
import vm from 'vm';
import axios from 'axios';
import store from '../../resources/js/store';
import loading from '../../resources/js/store/loading';
import messages from '../../resources/js/store/messages';

describe('existing Vuex startup and loading', () => {
    afterEach(() => { store.replaceState({ ...store.state, requestCount: 0 }); });

    it('starts with an empty loading module and only the root counter registered', () => {
        assert.strictEqual(store.state.requestCount, 0);
        assert.strictEqual(store.getters.loading, false);
        assert.deepStrictEqual(Object.keys(loading), []);
        assert.deepStrictEqual(Object.keys(store.state.loading), []);
        assert.strictEqual(store.getters.apiLoading, undefined);
        assert.strictEqual(store.getters.omimLoading, undefined);
        store.commit('addRequest');
        assert.strictEqual(store.state.requestCount, 1);
        assert.strictEqual(store.getters.loading, true);
        store.commit('addRequest');
        store.commit('removeRequest');
        assert.strictEqual(store.state.requestCount, 1);
        store.commit('removeRequest');
        assert.strictEqual(store.state.requestCount, 0);
        assert.strictEqual(store.getters.loading, false);
    });

    it('exports message mutations but no actions', () => {
        assert.strictEqual(messages.actions, undefined);
        store.commit('messages/addInfo', 'baseline message');
        assert.deepStrictEqual(store.getters['messages/info'], ['baseline message']);
        store.commit('messages/removeInfo', 0);
        assert.deepStrictEqual(store.getters['messages/info'], []);
    });

    for (const fails of [false, true]) {
        it(`balances the actual app.js Axios interceptors on ${fails ? 'failure' : 'success'}`, async () => {
            let complete;
            const client = axios.create({ adapter: config => new Promise((resolve, reject) => {
                complete = () => fails ? reject(new Error('mock HTTP failure')) : resolve({
                    data: {}, status: 200, statusText: 'OK', headers: {}, config
                });
            }) });
            // Execute the unmodified interceptor registration block, not a test reimplementation.
            // Full app bootstrap is intentionally excluded: it initializes survey DOM/plugins.
            const source = fs.readFileSync(path.resolve('resources/js/app.js'), 'utf8');
            const start = source.indexOf('window.axios.interceptors.request.use(');
            const end = source.indexOf("if (document.getElementById('app'))", start);
            assert.ok(start >= 0 && end > start, 'app interceptor block must remain identifiable');
            vm.runInNewContext(source.slice(start, end), { window: { axios: client }, store, Promise });
            const request = client.get('/baseline-mocked');
            await new Promise(resolve => setImmediate(resolve));
            assert.strictEqual(store.state.requestCount, 1);
            assert.strictEqual(store.getters.loading, true);
            complete();
            if (fails) {
                await request.then(() => assert.fail('expected failure'), error => assert.strictEqual(error.message, 'mock HTTP failure'));
            } else {
                assert.strictEqual((await request).status, 200);
            }
            assert.strictEqual(store.state.requestCount, 0);
            assert.strictEqual(store.getters.loading, false);
        });
    }
});
