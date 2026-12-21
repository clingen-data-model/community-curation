

<template>
    <div class="component-container">
        <div v-if="$store.state.user.isProgrammer() " class="p-2 border my-2">
            <div>
                <small class="text-muted">Dev tools</small>
            </div>
            <button class="btn btn-dark btn-sm" @click="findVolunteer">Reload volunteer</button>
        </div>

        <div class="card loading text-center" v-if="loading && !volunteer.name">
            <div class="card-header">Loading volunteer...</div>
        </div>
        <div class="card card-default" v-if="!loading || volunteer.name">
            <div class="card-header">
                <div v-if="user.isAdminOrProgrammer()">
                    <action-dropdown id="user-menu-dropdown" text="..." variant="light" no-caret class="float-right" right>
                        <li role="presentation"><button type="button" class="dropdown-item" role="menuitem" @click="showStatusForm = true">Update Status</button></li>
                        <li role="presentation"><button type="button" class="dropdown-item" role="menuitem" @click="showVolunteerTypeForm = true" v-if="!volunteer.isComprehensive()">Make Comprehensive</button></li>
                        <li role="presentation"><button type="button" class="dropdown-item" role="menuitem" @click="impersonateVolunteer" v-if="$store.state.user.isProgrammer() || $store.state.user.isAdmin()">Impersonate this volunteer</button></li>
                    </action-dropdown>
                </div>
                <h3 class="mb-0">Volunteer - {{volunteer.name || 'loading...'}} <small>({{volunteer.id}})</small></h3>
            </div>
            <div class="card-body">

                <only-this-volunteer :volunteer="volunteer">
                    <demographic-info :volunteer="volunteer" @updated="handleUpdate"></demographic-info>
                </only-this-volunteer>

                <non-volunteer>
                    <volunteer-status-alert
                        :volunteer="volunteer"
                        @updatestatus="showStatusForm = true"
                        @updatevolunteer="findVolunteer"
                    ></volunteer-status-alert>
                </non-volunteer>
                <section-tabs :tabs="detailTabs" content-class="p-3 border-left border-right border-bottom">
                    <template #summary>
                        <volunteer-summary
                            :volunteer="volunteer"
                            @updatestatus="showStatusForm = true"
                            @updatevolunteer="handleUpdate"
                        ></volunteer-summary>
                    </template>
                    <template #attestations>
                        <attestations-list :volunteer="volunteer"></attestations-list>
                    </template>
                    <template #trainings>
                        <trainings-list :volunteer="volunteer"></trainings-list>
                    </template>
                    <template #documents>
                        <documents-card :volunteer="volunteer"></documents-card>
                    </template>
                    <template #priorities>
                        <priorities-list :volunteer="volunteer"></priorities-list>
                    </template>
                    <template #survey>
                        <survey-responses :volunteer="volunteer"></survey-responses>
                    </template>
                    <template #notes>
                        <notes-list notable-type="App\User" :notable-id="volunteer.id"></notes-list>
                    </template>
                </section-tabs>
            </div>
        </div>
        <b-modal title="Update Status" hide-footer v-model="showStatusForm">
            <status-form
                :volunteer="volunteer"
                @updatevolunteer="reloadVolunteer"
                @no-change="showStatusForm = false"
            ></status-form>
        </b-modal>
        <comprehensive-convert-confirmation
            :volunteer="volunteer"
            v-model="showVolunteerTypeForm"
            @saved="handleVolunteerConversion"
        />
        <b-modal
            v-model="showImpersonatingProgress"
            hide-footer
            hide-header
            no-close-on-backdrop
            no-close-on-escape
            hide-header-close
        >
            <h3 class="text-center">Impersonating {{ volunteer.name }}.</h3>
            <p class="text-center">
                The page will reload in a moment...
            </p>
        </b-modal>

    </div>
</template>

<script>
import SectionTabs from '../ui/SectionTabs';
import ActionDropdown from '../ui/ActionDropdown';
    import {mapGetters} from 'vuex'
    import findVolunteer from '../../resources/volunteers/find_volunteer'
    import impersonateUser from '../../resources/users/impersonate_user'

    import volunteerSummary from './partials/tabs/VolunteerSummary'
    import SurveyResponses from './partials/tabs/SurveyResponses'

    import AttestationsList from './partials/AttestationsList';
    import volunteerStatusAlert from './partials/VolunteerStatusAlert'
    import ApplicationData from './partials/ApplicationData'
    import PrioritiesList from './partials/PrioritiesList'
    import StatusForm from './partials/StatusForm'
    import Volunteer from '../../entities/volunteer'
    import DocumentsCard from './partials/DocumentsCard'
    import TrainingsList from './partials/TrainingsList'
    import DemographicInfo from './partials/DemographicInfo'
    import ComprehensiveConvertConfirmation from './ComprehensiveConvertConfirmation.vue'

    export default {
        props: {
            id: {
                type: Number,
                required: true
            },
            initialVolunteer: {
                type: Object,
                default() {
                    return {};
                }
            }
        },
        components: {
        SectionTabs,
        ActionDropdown,
            volunteerSummary,
            volunteerStatusAlert,
            ApplicationData,
            PrioritiesList,
            StatusForm,
            DocumentsCard,
            AttestationsList,
            SurveyResponses,
            TrainingsList,
            DemographicInfo,
            ComprehensiveConvertConfirmation
        },
        data() {
            return {
                testing: true,
                loading: false,
                volunteer: new Volunteer(this.initialVolunteer),
                application: {},
                showStatusForm: false,
                showVolunteerTypeForm: false,
                newStatus: null,
                showImpersonatingProgress: false
            }
        },
        computed: {
            detailTabs() {
                return [
                    {key: 'summary', title: 'Summary'},
                    {key: 'attestations', title: 'Attestations'},
                    {key: 'trainings', title: 'Trainings'},
                    {key: 'documents', title: 'Documents'},
                    ...(this.volunteer.isComprehensive() ? [{key: 'priorities', title: 'Priorities'}] : []),
                    {key: 'survey', title: 'Survey Data'},
                    ...(this.user.hasPermission('create notes') ? [{key: 'notes', title: 'Notes'}] : [])
                ];
            },
            isComprehensive: function () {
                return this.volunteer.volunteer_type_id == 2;
            },
            ...mapGetters({user: 'getUser'})
        },
        methods: {
            findVolunteer: async function () {
                this.loading = true;
                this.volunteer = await findVolunteer(this.id);
                this.loading = false;
            },
            fetchVolunteerStatuses: async function () {
                this.volunteerStatuses = await getAllVolunteerStatuses();
            },
            closeStatusWindow() {
                this.showStatusForm = false;
            },
            reloadVolunteer() {
                this.closeStatusWindow();
                this.findVolunteer();
            },
            handleVolunteerConversion() {
                this.findVolunteer()
                this.showVolunteerTypeForm = false
            },
            handleUpdate(updatedVolunteer) {
                if (updatedVolunteer) {
                    this.volunteer = updatedVolunteer
                    return;
                }
                this.findVolunteer()
            },
            impersonateVolunteer()
            {
                this.showImpersonatingProgress = true;
                impersonateUser(this.volunteer.id);
            }
        },
        created() {
            if (this.initialVolunteer == {}) {
                this.findVolunteer()
            }
        }

}
</script>
