<template>
    <div :id="id" class="dropdown b-dropdown btn-group" :class="{ show: open }" @keydown="onKeydown">
        <button ref="toggle" type="button" class="btn dropdown-toggle"
            :class="[`btn-${variant}`, size ? `btn-${size}` : '', { 'dropdown-toggle-no-caret': noCaret }]"
            :id="`${menuId}-toggle`" :disabled="disabled" aria-haspopup="menu"
            :aria-expanded="open ? 'true' : 'false'" :aria-controls="menuId" @click="open = !open">{{text}}</button>
        <ul v-show="open" :id="menuId" class="dropdown-menu" :class="{ show: open, 'dropdown-menu-right': right }"
            role="menu" :aria-labelledby="`${menuId}-toggle`" @click="onItemClick">
            <slot />
        </ul>
    </div>
</template>
<script>
import { useId } from 'vue';
import Popper from 'popper.js';
export default {
    props: {
        id: String, text: String, variant: { type: String, default: 'secondary' }, size: String,
        disabled: Boolean, right: Boolean, noCaret: Boolean
    },
    setup() { return { menuId: `dropdown-${useId()}` }; },
    data() { return { open: false }; },
    watch: {
        disabled(value) { if (value) this.open = false; },
        async open(value) {
            if (this.positioner) { this.positioner.destroy(); this.positioner = null; }
            if (!value) return;
            await this.$nextTick();
            if (this.open && this.$el.isConnected) {
                this.positioner = new Popper(this.$refs.toggle, this.$el.querySelector('.dropdown-menu'), {
                    placement: this.right ? 'bottom-end' : 'bottom-start',
                    modifiers: { preventOverflow: { boundariesElement: 'scrollParent' } }
                });
            }
        }
    },
    mounted() {
        document.addEventListener('click', this.outside);
        document.addEventListener('focus', this.outside, true);
    },
    beforeUnmount() {
        document.removeEventListener('click', this.outside);
        document.removeEventListener('focus', this.outside, true);
        if (this.positioner) this.positioner.destroy();
    },
    methods: {
        outside(event) { if (!this.$el.contains(event.target)) this.open = false; },
        items() { return Array.from(this.$el.querySelectorAll('.dropdown-item:not(:disabled):not(.disabled)')); },
        onItemClick(event) {
            const item = event.target.closest('.dropdown-item');
            if (item && !item.disabled && !item.classList.contains('disabled')) this.open = false;
        },
        async onKeydown(event) {
            if (this.disabled) return;
            if (event.key === 'Escape' && this.open) {
                event.preventDefault(); event.stopPropagation(); this.open = false; this.$refs.toggle.focus(); return;
            }
            if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
            event.preventDefault();
            const wasOpen = this.open;
            this.open = true;
            await this.$nextTick();
            const items = this.items();
            if (!items.length) return;
            const current = items.indexOf(document.activeElement);
            let index;
            if (event.key === 'Home') index = 0;
            else if (event.key === 'End') index = items.length - 1;
            else if (!wasOpen || current < 0) index = event.key === 'ArrowUp' ? items.length - 1 : 0;
            else index = Math.max(0, Math.min(items.length - 1, current + (event.key === 'ArrowDown' ? 1 : -1)));
            items[index].focus();
        }
    }
};
</script>
