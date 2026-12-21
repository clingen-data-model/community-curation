<template>
    <button type="button" aria-label="Delete" class="btn btn-xs border" @click="$emit('click')">
        <app-icon name="x" variant="danger"></app-icon>
    </button>
</template>
<script>
import AppIcon from './ui/Icon';
export default {
    components: { AppIcon },
    emits: ['click'],
}
</script>