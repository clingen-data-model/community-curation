<template>
    <BModal :model-value="open" :title="title" :ok-title="confirmLabel"
        :ok-disabled="busy" :cancel-disabled="busy"
        :no-close-on-esc="!closeOnEscape" :no-close-on-backdrop="!closeOnBackdrop"
        @update:model-value="$emit('update:open', $event)"
        @show="$emit('opening')" @shown="$emit('opened')"
        @ok="confirm" @hide="closing" @hidden="$emit('closed')">
        <slot />
    </BModal>
</template>
<script>
import { BModal } from 'bootstrap-vue-next/components/BModal';

// Never expose a third-party event object to application callers.
function decision(reason) {
    return { reason, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } };
}

export default {
    components: { BModal },
    props: {
        open: Boolean, busy: Boolean,
        title: { type: String, required: true },
        confirmLabel: { type: String, default: 'Confirm' },
        closeOnEscape: { type: Boolean, default: true },
        closeOnBackdrop: { type: Boolean, default: true }
    },
    emits: ['update:open', 'opening', 'opened', 'confirm', 'cancel', 'before-close', 'closed'],
    methods: {
        confirm(event) {
            const request = decision('confirm');
            this.$emit('confirm', request);
            if (request.defaultPrevented) event.preventDefault();
        },
        closing(event) {
            const reasons = { ok: 'confirm', cancel: 'cancel', esc: 'escape', backdrop: 'backdrop', close: 'close' };
            const request = decision(reasons[event.trigger] || 'programmatic');
            if (['cancel', 'escape', 'backdrop', 'close'].includes(request.reason)) this.$emit('cancel', request);
            this.$emit('before-close', request);
            if (request.defaultPrevented) event.preventDefault();
        }
    }
};
</script>
