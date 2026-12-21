<template>
    <div>
        <div
            class="progress"
            v-show="loading"
            style="position:fixed; top:0; left:0; right:0; border-radius: 0; z-index: 2000; height: 10px"
        >
            <!-- Full width is visual only: outstanding requests have no completion percentage. -->
            <div
                class="progress-bar progress-bar-striped progress-bar-animated"
                style="width: 100%"
                role="progressbar"
                aria-label="Loading"
                aria-valuemin="0"
                aria-valuemax="100"
            ></div>
        </div>
    </div>
</template>
<script>
export default {
    computed: {
        loading() {
            return this.$store.getters.loading;
        }
    }
}
</script>
