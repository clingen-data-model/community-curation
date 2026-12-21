<template>
    <div class="tabs" :class="{ row: vertical }">
        <div :class="vertical ? 'col-auto' : ''">
            <ul class="nav" :class="[pills ? 'nav-pills' : 'nav-tabs', { 'flex-column': vertical }]"
                role="tablist" :aria-orientation="vertical ? 'vertical' : 'horizontal'">
                <li v-for="(tab, index) in tabs" :key="tab.key" class="nav-item" role="presentation">
                    <button type="button" class="nav-link" :class="{ active: activeKey === tab.key, disabled: tab.disabled }"
                        :id="`${tabsId}-${tab.key}-tab`" role="tab" :disabled="tab.disabled"
                        :aria-selected="activeKey === tab.key ? 'true' : 'false'" :aria-controls="`${tabsId}-${tab.key}-panel`"
                        :tabindex="activeKey === tab.key ? 0 : -1" @click="select(index)" @keydown="onKeydown($event, index)">
                        <slot :name="`title-${tab.key}`">{{tab.title}}</slot>
                    </button>
                </li>
            </ul>
        </div>
        <div class="tab-content" :class="[contentClass, { col: vertical }]">
            <div v-for="tab in tabs" :key="tab.key" v-show="activeKey === tab.key" class="tab-pane"
                :class="{ active: activeKey === tab.key }" role="tabpanel" :id="`${tabsId}-${tab.key}-panel`"
                :aria-labelledby="`${tabsId}-${tab.key}-tab`">
                <slot :name="tab.key" />
            </div>
        </div>
    </div>
</template>
<script>
import { useId } from 'vue';
export default {
    // Retain the existing Vue 2 value/input contract for TrainingSessionList.
    emits: ['input'],
    props: { tabs: { type: Array, required: true }, value: Number, pills: Boolean, vertical: Boolean, contentClass: String },
    setup() { return { tabsId: `tabs-${useId()}` }; },
    data() { return { activeKey: null, activeIndex: -1 }; },
    watch: {
        value() { this.reconcile(true); },
        tabs: { immediate: true, handler() { this.reconcile(false); } }
    },
    methods: {
        reconcile(fromValue) {
            if (!fromValue && this.tabs.some(tab => tab.key === this.activeKey && !tab.disabled)) {
                this.activeIndex = this.tabs.findIndex(tab => tab.key === this.activeKey);
                return;
            }
            // When conditional tabs disappear, retain the old numeric position,
            // or choose the last enabled tab if that position was removed.
            const index = fromValue || this.activeIndex < 0 ? this.value : this.activeIndex;
            const requested = index >= this.tabs.length ? this.tabs.slice().reverse().find(tab => !tab.disabled) : this.tabs[index];
            const tab = requested && !requested.disabled ? requested : this.tabs.find(tab => !tab.disabled);
            this.activeKey = tab ? tab.key : null;
            this.activeIndex = tab ? this.tabs.indexOf(tab) : -1;
            if (tab && this.value !== undefined && this.value !== this.tabs.indexOf(tab)) this.$emit('input', this.tabs.indexOf(tab));
        },
        select(index) {
            const tab = this.tabs[index];
            if (!tab || tab.disabled || tab.key === this.activeKey) return;
            this.activeKey = tab.key;
            this.activeIndex = index;
            this.$emit('input', index);
        },
        async onKeydown(event, index) {
            const previous = this.vertical ? 'ArrowUp' : 'ArrowLeft';
            const next = this.vertical ? 'ArrowDown' : 'ArrowRight';
            if (![previous, next, 'Home', 'End'].includes(event.key)) return;
            event.preventDefault();
            const enabled = this.tabs.map((tab, i) => tab.disabled ? -1 : i).filter(i => i >= 0);
            if (!enabled.length) return;
            const position = enabled.indexOf(index);
            const target = event.key === 'Home' ? enabled[0] : event.key === 'End' ? enabled[enabled.length - 1]
                : enabled[(position + (event.key === next ? 1 : -1) + enabled.length) % enabled.length];
            this.select(target);
            await this.$nextTick();
            this.$el.querySelectorAll('[role="tab"]')[target].focus();
        }
    }
};
</script>
<style scoped>
.nav-link:not(.active) { background-color: transparent; }
.nav-pills .nav-link { border: 0; }
</style>
