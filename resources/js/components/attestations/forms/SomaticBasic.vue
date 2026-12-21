<template>
    <attestation-form title="Somatic Cancer Volunteer Curator Attestation" :signable="allYes">
        <p>
            <strong>
                Please review the statements below and check "Yes" or "No". Then sign your name to signify that you have reviewed these training materials.
            </strong>
        </p>
        
        <question-block>
            <template v-slot:question-text>
                <div class="mb-1">
                     I have attended the live ClinGen Somatic – CIViC training Session.
                </div>
            </template>
            <template v-slot:answer-block>
                <radio-group
                    name="attendedCIVicTraining"
                    v-model="attendedCIVicTraining"
                    :options="[{label: 'Yes', value: 1}, {label: 'No', value: 0}]"
                ></radio-group>
            </template>

        </question-block>

        <div v-show="attendedCIVicTraining === 0" class="pl-4">
            <question-block>
                <template v-slot:question-text>
                    <div>
                            I have watched the "CIViC - Getting Started" video.
                    </div>
                </template>
                <template v-slot:answer-block>
                    <radio-group
                        name="watchedCIVicGettingStarted"
                        v-model="watchedCIVicGettingStarted"
                        :options="[{label: 'Yes', value: 1}, {label: 'No', value: 0}]"
                        ></radio-group>
                </template>
            </question-block>
            
            <question-block>
                <template v-slot:question-text>
                    <div>
                            I have watched the "CIViC - Adding Evidence" video.
                    </div>
                </template>
                <template v-slot:answer-block>
                    <radio-group
                        name="watchedCIVicAddingEvidence"
                        v-model="watchedCIVicAddingEvidence"
                        :options="[{label: 'Yes', value: 1}, {label: 'No', value: 0}]"
                        ></radio-group>
                </template>
            </question-block>

            <question-block>
                <template v-slot:question-text>
                    <div>
                            I have watched the "CIViC - Editing Entities" video.
                    </div>
                </template>
                <template v-slot:answer-block>
                    <radio-group
                        name="watchedCIVicEditingEntities"
                        v-model="watchedCIVicEditingEntities"
                        :options="[{label: 'Yes', value: 1}, {label: 'No', value: 0}]"
                        ></radio-group>
                </template>
            </question-block>

            <question-block>
                <template v-slot:question-text>
                    <div>
                            I have read the “Somatic cancer variant curation and harmonization through consensus minimum variant level data” pape.
                    </div>
                </template>
                <template v-slot:answer-block>
                    <radio-group
                        name="readCurationAndHarmonization"
                        v-model="readCurationAndHarmonization"
                        :options="[{label: 'Yes', value: 1}, {label: 'No', value: 0}]"
                        ></radio-group>
                </template>
            </question-block>
        </div>

        <question-block>
            <template v-slot:question-text>
                <div>
                       I have created a CIViC account
                </div>
            </template>
            <template v-slot:answer-block>
                <radio-group
                    name="createdCIVicAccount"
                    v-model="createdCIVicAccount"
                    :options="[{label: 'Yes', value: 1}, {label: 'No', value: 0}]"
                    ></radio-group>
            </template>
        </question-block>

        <question-block v-if="createdCIVicAccount == 1" class="pl-4 mb-4" style="display:flex">
            <template v-slot:question-text>
                <div>
                    Please provide your CIViC username:
                </div>
            </template>
            <template v-slot:answer-block>
                <div class="form-inline ml-2">
                    <input class="form-control form-control-sm" type="text" name="CIViCUsername" v-model="CIViCUsername">
                </div>
            </template>
        </question-block>

        <question-block class="mb-4">
            <template v-slot:question-text>
                <div>
                    Which CDWG (task forces) or SC-VCEP would you like to participate in? <span class="font-italic">Check the SVCEP Groups <a href="https://clinicalgenome.org/working-groups/clinical-domain/somatic-cancer-cdwg/" target="_blank">here</a>.</span>
                </div>
            </template>
            <template v-slot:answer-block>
                <div class="form-inline">
                    <input type="text" name="scvcepGroupPreference" v-model="scvcepGroupPreference" class="form-control form-control-sm" size="50" max="200">
                </div>
            </template>
            
        </question-block>

        <br />
        
        <template v-slot:signature-text>
            <div>I, {{attestation.user.name}}, attest that as of {{signedAt}} I have completed all the elements of the Somatic Cancer Training.</div>
        </template>
    </attestation-form>
</template>

<script>
    import moment from 'moment'

    export default {
        props: {
            attestation: {
                type: Object,
                required: true
            }
        },
        data() {
            return {
                attendedCIVicTraining: null,
                watchedCIVicGettingStarted: null,
                watchedCIVicAddingEvidence: null,
                watchedCIVicEditingEntities: null,
                readCurationAndHarmonization: null,
                createdCIVicAccount: null,
                CIViCUsername: null,
                scvcepGroupPreference: null,

                signedAt: moment().format('YYYY-MM-DD') 
            }
        },
        computed: {
            civicQuestionsCompleted() {
                if (this.attendedCIVicTraining === 0) {
                    return this.watchedCIVicGettingStarted == 1
                        && this.watchedCIVicAddingEvidence == 1
                        && this.watchedCIVicEditingEntities == 1
                        && this.readCurationAndHarmonization == 1;
                } else {
                    return true;
                }
            },
            allYes: function () {
                return this.civicQuestionsCompleted
                        && this.createdCIVicAccount === 1
                        && this.CIViCUsername != '' && this.CIViCUsername !== null
                        && this.scvcepGroupPreference != '' && this.scvcepGroupPreference !== null
            }
        }
    
}
</script>