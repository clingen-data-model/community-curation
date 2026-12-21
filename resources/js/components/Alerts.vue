<template>
    <transition-group name="fade" tag="div" class="alerts-container">
        <notice v-for="(msg, idx) in info"
            v-bind:key="`info-${idx}`"
            class="alert-info"
            v-on:cleared="removeInfo(idx)"
            :duration="5000"
        >
            {{msg}}
        </notice>
        <notice v-for="(msg, idx) in errors"
            v-bind:key="`error-${idx}`"
            class="alert-danger"
            :auto-close="false"
            v-on:cleared="removeError(idx)"
        >
            {{msg}}
        </notice>
    </transition-group>
</template>
<script>
    import {mapState, mapMutations} from 'vuex';
    import notice from './Notice'

    export default {
        components: {
            notice
        },
        computed: {
            ...mapState('messages', {
                info: state => state.info,
                errors: state => state.errors
            }),
        },
        methods: {
            ...mapMutations('messages', [
                'addInfo',
                'addError',
                'removeInfo',
                'removeError'
            ])
        },

    }
</script>