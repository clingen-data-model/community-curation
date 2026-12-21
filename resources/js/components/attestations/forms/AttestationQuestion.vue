<template>
    <question-block class="border-top pt-1 attestation-question">
        <template v-slot:question-text>
                {{question}}
        </template>
        <pre>{{proxyValue}}</pre>
        <template v-slot:answer-block>
            <boolean-radio-group
                :name="name"
                v-model="proxyValue"
                class="ml-3 mt-1"
            ></boolean-radio-group>
        </template>
    </question-block>

</template>
<script>
export default {
    emits: ['input'],
    props: {
        question: {
            type: String,
            required: true
        },
        name: {
            type: String,
            required: true
        },
        value: {
            type: [String, Number, Object]
        }
    },
    computed: {
        proxyValue: {
            immediate: true,
            get() {
                return this.value;
            },
            set(newValue) {
                this.$emit('input', newValue);
            }
        },
    }
}
</script>