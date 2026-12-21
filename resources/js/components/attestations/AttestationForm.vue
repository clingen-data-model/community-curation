<template>
    <div class="row justify-content-md-center">
        <div class="col-md-8">
            <div class="card">
                <div class="card-header">
                    <h2>{{title}}</h2>
                </div>
                <div class="card-body">

                        <slot></slot>
                        <div class="d-flex mt-2 pt-3 border-top" style="font-size: 1rem" v-show="signable">
                            <div>
                                <input 
                                    type="checkbox" 
                                    :value="1" 
                                    id="sig-checkbox" 
                                    class="mr-3 pt-1" 
                                    style="transform: scale(1.5);"
                                    :disabled="!signable"
                                    name="signature"
                                    v-model="signature"
                                >
                            </div>
                            <label for="sig-checkbox" >
                                <slot name="signature-text"></slot>
                            </label>
                        </div>


                </div>
                <div class="card-footer">
                    <div>
                        <button class="btn btn-default" @click="cancelFormSubmission">Cancel</button>
                        <button class="btn btn-primary" :disabled="!submitable" type="submit">Complete Attestation</button>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<script>
    import moment from 'moment';

    export default {
        name: 'AttestationForm',
        props: {
            title: {
                type: String,
                required: true
            },
            signable: {
                type: Boolean,
                required: true
            }
        },
        data() {
            return {
                submitting: false,
                signature: null
            }
        },
        computed: {
            submitable: function () {
                return this.signable && this.signature;
            }
        },
        watch: {
            signable() {
                if (!this.signable) {
                    this.signature = false;
                }
            }
        },
        methods: {
            cancelFormSubmission() {
                window.history.back();
            },
        }
    
}
</script>