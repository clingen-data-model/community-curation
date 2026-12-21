<template>
    <svg class="ccdb-icon" :class="variant ? `text-${variant}` : null" :data-icon="name"
        xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="1em" height="1em"
        fill="currentColor" focusable="false" :role="label ? 'img' : null"
        :aria-label="label || null" :aria-hidden="label ? null : 'true'">
        <title v-if="label">{{label}}</title>
        <path v-bind="path" v-for="(path, index) in paths" :key="index" />
    </svg>
</template>
<script>
import definitions from './icon-paths';
export default {
    props: {
        name: { type: String, required: true },
        label: String,
        variant: String
    },
    computed: { paths() { return definitions[this.name] || []; } }
};
</script>
<style scoped>
.ccdb-icon { display: inline-block; overflow: visible; vertical-align: -0.15em; }
</style>
