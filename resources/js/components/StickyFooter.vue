<template>
    <div class="fixed-bottom py-2 bg-white border-top"> 
        <button 
            class="btn btn-light border float-right mr-2"
            :class="'btn-'+buttonSize"
            type="button"
            :aria-label="expanded ? 'Collapse footer' : 'Expand footer'"
            :aria-expanded="expanded ? 'true' : 'false'"
            @click="expanded = !expanded"
        >
            <app-icon :name="icon"></app-icon
        ></button>
        <div class="container" v-if="expanded">
            <slot></slot>
        </div>
    </div>
</template>
<script>
import AppIcon from './ui/Icon';
export default {
    components: { AppIcon },
    props: {
        
    },
    data() {
        return {
            expanded: true
        }
    },
    computed: {
        buttonSize() {
            return this.expanded ? 'sm' : 'xxs'
        },
        icon() {
            return this.expanded ? 'chevron-down' : 'chevron-up'
        }
    },
    methods: {

    }
}
</script>