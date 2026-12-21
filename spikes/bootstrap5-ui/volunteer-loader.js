import getPageOfVolunteers from '../../resources/js/resources/volunteers/get_page_of_volunteers';

// Promise counterpart to VolunteerIndex.volunteerProvider; its URL builder is reused unchanged.
export default async function loadVolunteers(context) {
    const params = { ...context, filter: { ...context.filter }, highest_ed: 1 };
    if (params.filter.curation_activity_id == -1) {
        params.with = ['priorities', 'priorities.curationActivity', 'priorities.curationGroup'];
    }
    const response = await getPageOfVolunteers(params);
    return { rows: response.data.data, total: response.data.meta.total };
}
