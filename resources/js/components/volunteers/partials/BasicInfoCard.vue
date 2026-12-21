

<template>
        <div class="card p-3 mb-3">
            <h4>
                <span>Basic Information</span>
                <button class="btn btn-sm btn-default border float-right" @click="showBasicInfoForm = !showBasicInfoForm">Edit</button>
            </h4>
            
            <hypothesis-reminder 
                :volunteer="volunteer" 
                v-on:share_hypothesis="showBasicInfoForm = true"
            ></hypothesis-reminder>
    
            <dl class="row">
                <dt class="col-sm-5">Email:</dt>
                <dd class="col-sm-7">
                    <span v-if="volunteer.email">{{ volunteer.email }}</span>
                </dd>

                <dt class="col-sm-5">ORCID ID:</dt>
                <dd class="col-sm-7">
                    <span v-if="volunteer.orcid_id">{{volunteer.orcid_id}}</span>
                    <span v-else @click="showBasicInfoForm = true" class="text-muted cursor-pointer">
                        add <span class="material-icons"><small><small>edit</small></small></span>
                    </span>
                </dd>

                <dt class="col-sm-5">hypothes.is username:</dt>
                <dd class="col-sm-7">
                    <a v-if="volunteer.hypothesis_id" :href="`https://hypothes.is/users/${volunteer.hypothesis_id}`" :target="`hypothes.is-${volunteer.hypothesis_id}`">{{volunteer.hypothesis_id}}</a>
                    <span v-else @click="showBasicInfoForm = true" class="text-muted cursor-pointer">
                        add <span class="material-icons"><small><small>edit</small></small></span>
                    </span>
                </dd>

                <dt class="col-sm-5">Institution:</dt>
                <dd class="col-sm-7">
                    <span v-if="volunteer.institution">{{ volunteer.institution }}</span>
                </dd>

                <dt class="col-sm-5">Address:</dt>
                <dd class="col-sm-7">
                    <div v-if="volunteer.street1">{{ volunteer.street1 }}</div>
                    <div v-if="volunteer.street2">{{ volunteer.street2 }}</div>
                    <div>
                        <span v-if="volunteer.city">{{ volunteer.city }}</span>
                        <span v-if="volunteer.state">, {{ volunteer.state }}</span>
                        <span v-if="volunteer.zip">, {{ volunteer.zip }}</span>
                    </div>
                    <div v-if="volunteer.country_id">{{ countryLookup[volunteer.country_id] }}</div>
                </dd>
                <dt class="col-sm-5">Closest City &amp; Timezone<br></dt>
                <dd class="col-sm-7">{{volunteer.timezone}} - {{currentTimezone}}</dd>
            </dl>
            
            <already-member-notice :volunteer="volunteer"></already-member-notice>

            <b-modal v-model="showBasicInfoForm" title="Edit Contact Info" hide-footer size="lg">
                <basic-info-form 
                    :volunteer="volunteer"
                    :countries="countries"
                    @saved="handleFormSave"
                ></basic-info-form>
            </b-modal>
        </div>
</template>

<script>
    import getAllCountries from '../../../resources/volunteers/get_all_countries'

    import AlreadyMemberNotice from './AlreadyMemberNotice'
    import BasicInfoForm from './BasicInfoForm'
    import HypothesisReminder from './HypothesisReminder'

    export default {
        emits: ['updatevolunteer'],
        components: {
            AlreadyMemberNotice,
            BasicInfoForm,
            HypothesisReminder,
        },
        props: {
            volunteer: {
                reqired: true,
                type: Object
            }
        },
        data() {
            return {
                showBasicInfoForm: false,
                countries: []
            }
        },
        methods: {
            fetchCountries: async function() {
                this.countries = await getAllCountries();
            },
            handleFormSave(eventData) {
                this.showBasicInfoForm = false;
                this.$emit('updatevolunteer', eventData);
            }
        },
        computed: {
            countryLookup() {
                const lookup = {}
                for (let country of this.countries) {
                    lookup[country.id] = country.name
                }
                return lookup
            },
            currentTimezone() {
                return moment().tz(this.volunteer.timezone).zoneAbbr();
            }
        },
        mounted() {
            this.fetchCountries()
        }
    }
</script>