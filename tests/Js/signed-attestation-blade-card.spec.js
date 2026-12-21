import assert from 'assert';
import fs from 'fs';
import { mount } from '@vue/test-utils';

// Model only the exact signed branch for the DOM/Vue boundary. The PHP unit tests
// independently execute the real Blade compiler, including the unsigned include.
function signedContent(owner) {
    const source = fs.readFileSync('resources/views/attestations/attestation.blade.php', 'utf8');
    const signed = source.match(/@if \(\$attestation->signed_at\)([\s\S]*?)\s*@else\s*@include/);
    assert.ok(signed);
    const branch = /@if\(Auth::user\(\)->id == \$attestation->user_id\)([\s\S]*?)@else([\s\S]*?)@endif/;
    assert.ok(branch.test(signed[1]));
    return signed[1].replace(branch, (_, home, volunteer) => owner ? home : volunteer)
        .replace('{{$attestation->user_id}}', '7');
}

describe('signed attestation native Blade card boundary', () => {
    let wrapper, host;
    afterEach(() => {
        if (wrapper) wrapper.unmount();
        if (host) host.remove();
        wrapper = host = null;
    });

    for (const [owner, href, label] of [[true, '/', 'Go back home'], [false, '/volunteers/7', 'Back to volunteer']]) {
        it(`preserves ${owner ? 'owner' : 'other viewer'} navigation under the compat root without CardPlugin`, () => {
            host = document.createElement('div');
            host.innerHTML = signedContent(owner);
            document.body.appendChild(host);
            const template = host.innerHTML;
            host.innerHTML = '';
            wrapper = mount({ template }, { attachTo: host });
            const card = host.querySelector('div.card.lead');
            assert.ok(card);
            assert.strictEqual(card.children.length, 1);
            const body = card.firstElementChild;
            assert.strictEqual(body.tagName, 'DIV');
            assert.strictEqual(body.className, 'card-body');
            assert.strictEqual(body.querySelector('p').textContent, 'This attestation has already been completed.');
            const links = body.querySelectorAll('a');
            assert.strictEqual(links.length, 1);
            assert.strictEqual(links[0].getAttribute('href'), href);
            assert.strictEqual(links[0].textContent, label);
            assert.strictEqual(links[0].tabIndex, 0);
            assert.strictEqual(links[0].getAttribute('tabindex'), null);
            assert.strictEqual(host.querySelector('b-card, [role], [aria-live]'), null);
        });
    }
});
