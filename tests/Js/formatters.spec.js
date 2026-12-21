import assert from 'assert';
import moment from 'moment-timezone';
import { ucfirst, formatDate, boolToHuman } from '../../resources/js/formatters';

// Fixed expectations in the two regression zones; retain local-time semantics
// when a developer runs npm test in another timezone without setting TZ.
function expectedDate(input, format, utc, newYork) {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (zone === 'UTC') return utc;
    if (zone === 'America/New_York') return newYork;
    return moment(input).format(format);
}

describe('Application formatters (former global filters)', () => {
    it('capitalizes only the first character of strings and rejects nonstrings', () => {
        assert.strictEqual(ucfirst('volunteer'), 'Volunteer');
        assert.strictEqual(ucfirst('eMAIL'), 'EMAIL');
        assert.strictEqual(ucfirst(''), '');
        [null, undefined, 1, {}, false].forEach(value => assert.strictEqual(ucfirst(value), ''));
    });

    it('preserves JavaScript truthiness rather than interpreting boolean-like strings', () => {
        [true, 1, 'false', '0', [], {}].forEach(value => assert.strictEqual(boolToHuman(value), 'Yes'));
        [false, 0, '', null, undefined, NaN].forEach(value => assert.strictEqual(boolToHuman(value), 'No'));
    });

    it('preserves null, invalid-date output and the undefined/current-time behavior', () => {
        assert.strictEqual(formatDate(null), null);
        assert.strictEqual(formatDate('2024-99-99'), 'Invalid date');
        const previousNow = moment.now;
        moment.now = () => Date.UTC(2024, 0, 15, 12);
        try {
            assert.strictEqual(formatDate(undefined), expectedDate(undefined, 'YYYY-MM-DD HH:mm', '2024-01-15 12:00', '2024-01-15 07:00'));
        } finally {
            moment.now = previousNow;
        }
    });

    it('preserves local dates, DST, explicit offsets and literal formatting', () => {
        assert.strictEqual(formatDate('2024-01-15T02:30:00Z', 'YYYY-MM-DD'), expectedDate('2024-01-15T02:30:00Z', 'YYYY-MM-DD', '2024-01-15', '2024-01-14'));
        assert.strictEqual(formatDate('2024-07-15T12:00:00Z'), expectedDate('2024-07-15T12:00:00Z', 'YYYY-MM-DD HH:mm', '2024-07-15 12:00', '2024-07-15 08:00'));
        assert.strictEqual(formatDate('2024-01-15T12:00:00+02:00', 'YYYY-MM-DD hh:mm a'), expectedDate('2024-01-15T12:00:00+02:00', 'YYYY-MM-DD hh:mm a', '2024-01-15 10:00 am', '2024-01-15 05:00 am'));
        assert.strictEqual(formatDate('2024-01-15T12:00:00Z', 'YYYY-MM-DD \\at h:mm a'), expectedDate('2024-01-15T12:00:00Z', 'YYYY-MM-DD \\at h:mm a', '2024-01-15 at 12:00 pm', '2024-01-15 at 7:00 am'));
    });
});
