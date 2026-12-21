import { defineAsyncComponent } from 'vue';

export default function registerComponents(app) {
    /**
     * Global components
     */
    app.component('non-volunteer', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "global-components" */ './components/NonVolunteer')));
    app.component('only-volunteer', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "global-components" */ './components/OnlyVolunteer')));
    app.component('only-this-volunteer', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "global-components" */ './components/OnlyThisVolunteer')));
    app.component('user-can', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "global-components" */ './components/UserCan')));

    app.component('global-progress', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "global-components" */ './components/GlobalProgress')));
    app.component('delete-button', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "global-components" */ './components/DeleteButton')));
    app.component('hypothesis-link', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "global-components" */ './components/HypothesisLink')));
    app.component('impersonate-control', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "global-components" */ './components/ImpersonateControl')));
    app.component('alerts', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "global-components" */ './components/Alerts')));
    app.component('help-button', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "global-components" */ './components/HelpButton')));
    app.component('screen-info', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "global-components" */ './components/ScreenInfo')));
    app.component('sticky-footer', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "global-components" */ './components/StickyFooter')));
    app.component('demo-warning', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "global-components" */ './components/DemoWarning')));

    app.component('rich-text', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "rich-text" */ './components/RichTextEditor')));

    /**
     * Layout components
     */
    app.component('row', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "global-components" */ './components/layout/Row')));
    app.component('column', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "global-components" */ './components/layout/Col')));

    /**
     * Curation activities
     */
    app.component('curation-activity-list', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "curation-activity-list" */ './components/curation_activities/CurationActivityList')));
    app.component('curation-activity-detail', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "curation-activity-detail" */ './components/curation_activities/CurationActivityDetail')));

    /**
     * Curation groups
     */
    app.component('curation-group-list', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "curation-group-list" */ './components/curation_groups/CurationGroupList')));
    app.component('curation-group-detail', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "curation-group-detail" */ './components/curation_groups/CurationGroupDetail')));

    /**
     * Form components
     */
    app.component('question-block', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "form-components" */ './components/forms/QuestionBlock')));
    app.component('radio-input', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "form-components" */ './components/forms/inputs/RadioInput')));
    app.component('radio-group', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "form-components" */ './components/forms/inputs/RadioGroup')));
    app.component('boolean-radio-group', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "form-components" */ './components/forms/inputs/BooleanRadioGroup')));
    app.component('validation-error', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "form-components" */ './components/ValidationError')));


    app.component('date-input', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "form-components" */ './components/forms/inputs/DateInput')));


    /**
     * Volunteer components
     */
    app.component('volunteer-index', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "volunteer-index" */ './components/volunteers/VolunteerIndex')));
    app.component('volunteer-detail', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "volunteer-detail" */ './components/volunteers/VolunteerDetail')));
    app.component('assignment-form', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "assignment-form" */ './components/assignments/AssignmentForm')));

    /**
     * Attestation Forms
     */
    app.component('attestation-form', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "attestation-form" */ './components/attestations/AttestationForm')));
    app.component('actionability-basic-form', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "actionability-basic-form" */ './components/attestations/forms/ActionabilityBasic')));
    app.component('dosage-basic-form', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "dosage-basic-form" */ './components/attestations/forms/DosageBasic')));
    app.component('baseline-basic-form', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "baseline-basic-form" */ './components/attestations/forms/BaselineBasic')));
    app.component('baseline-genetic-form', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "baseline-genetic-form" */ './components/attestations/forms/BaselineGenetic')));
    app.component('gene-basic-form', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "gene-basic-form" */ './components/attestations/forms/GeneBasic')));
    app.component('somatic-basic-form', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "somatic-basic-form" */ './components/attestations/forms/SomaticBasic')));
    app.component('variant-basic-form', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "variant-basic-form" */ './components/attestations/forms/VariantBasic')));

    /**
     * Training Session
     */
    app.component('training-session-list', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "training-session-list" */ './components/training_sessions/TrainingSessionList')));
    app.component('training-session-detail', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "training-session-detail" */ './components/training_sessions/TrainingSessionDetail')));

    /**
     * Reports
     */
    app.component('report-form', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "report-form" */ './components/reports/ReportForm')));

    app.component('volunteer-filters', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "volunteer-filters" */ './components/volunteers/VolunteerFilters')));

    app.component('pie-chart', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "pie-chart" */ './components/charts/PieChart')));

    /**
     * Notes
     */
    app.component('notes-list', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "notes-list" */ './components/notes/NotesList')));

    /**
     * Faqs
     */
    app.component('faq-list', defineAsyncComponent(() =>
        import ( /* webpackChunkName: "faq-list" */ './components/faq/FaqList')));
}
