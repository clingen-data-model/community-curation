<template>
    <input :id="id || inputId" type="text" class="form-control" :value="displayText"
        @input="onInput" @change="onChange" @blur="onBlur">
</template>
<script>
import { useId } from 'vue';
const text = value => value == null ? '' : String(value);

// Only the text/debounce behavior used by CCDB. No formatter or numeric coercion.
export default {
    model: { prop: 'value', event: 'update' },
    emits: ['update', 'input', 'change', 'blur'],
    props: {
        value: { type: [String, Number], default: '' },
        debounce: { type: [String, Number], default: 0 },
        id: String
    },
    setup() { return { inputId: `input-${useId()}` }; },
    data() { return { displayText: text(this.value), committedText: text(this.value) }; },
    watch: {
        value(value) {
            const next = text(value);
            if (next !== this.displayText || next !== this.committedText) {
                this.cancelPending();
                this.displayText = next;
                this.committedText = next;
            }
        }
    },
    beforeUnmount() { this.cancelPending(); },
    methods: {
        cancelPending() { clearTimeout(this.pendingUpdate); this.pendingUpdate = null; },
        update(value, force = false) {
            this.cancelPending();
            const commit = () => {
                if (value !== this.committedText) {
                    this.committedText = value;
                    this.$emit('update', value);
                }
            };
            const delay = Math.max(0, parseInt(this.debounce, 10) || 0);
            if (delay && !force) this.pendingUpdate = setTimeout(commit, delay);
            else commit();
        },
        onInput(event) {
            if (event.target.composing || event.defaultPrevented) return;
            this.displayText = event.target.value;
            this.update(this.displayText);
            this.$emit('input', this.displayText);
        },
        onChange(event) {
            if (event.defaultPrevented) return;
            this.displayText = event.target.value;
            this.update(this.displayText, true);
            this.$emit('change', this.displayText);
        },
        onBlur(event) {
            this.displayText = event.target.value;
            this.update(this.displayText, true);
            this.$emit('blur', event);
        }
    }
};
</script>
