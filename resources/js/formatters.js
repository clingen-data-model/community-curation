import moment from 'moment-timezone';

export function ucfirst(value) {
    if (typeof value !== 'string') return '';
    return value.charAt(0).toUpperCase() + value.slice(1);
}

export function formatDate(dateString, format = 'YYYY-MM-DD HH:mm') {
    if (dateString === null) return null;
    return moment(dateString).format(format);
}

export function boolToHuman(value) {
    return value ? 'Yes' : 'No';
}
