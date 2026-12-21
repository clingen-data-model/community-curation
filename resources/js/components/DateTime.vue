<template>
    <div>
        <div class="input-group" role="group">
            <date-picker class="form-control" v-model="dateValue" :id="dateInputId"></date-picker>
            <time-picker class="form-control" v-model="timeValue" :id="timeInputId"></time-picker>
            <div class="input-group-append" v-if="currentTimezone">
                <div class="input-group-text">{{ currentTimezone }}</div>
            </div>
        </div>
    </div>
</template>
<script>
import moment from 'moment'
import TimePicker from './forms/inputs/TimePicker'
import DatePicker from './forms/inputs/DatePicker'

export default {
    emits: ['input', 'change'],
    components: {
        TimePicker,
        DatePicker
    },
    props: {
        value: {
            required: true,
        },
        dateInputId: {
            required: false,
            type: String
        },
        timeInputId: {
            required: false,
            type: String
        }
    },
    data() {
        return {
            dateValue: null,
            timeValue: null
        }
    },
    computed: {
        currentTimezone() {
            return `${moment().tz(Intl.DateTimeFormat().resolvedOptions().timeZone).format('z')}`
        }
    },
    watch: {
        value: {
            immediate: true,
            handler: function (to, from) { 
                this.syncDateAndTime() 
            }
        },
        dateValue() {
            this.handleChange();
        },
        timeValue() {
            this.handleChange();
        }
    },
    methods: {
        handleChange() {
            let newDateTime = moment(this.dateValue + ' ' +this.timeValue, 'YYYY-MM-DD HH:mm:ss A');
            console.info('handleChange timeValue:', this.timeValue)
            console.info('handleChange', newDateTime)
            this.$emit('input', newDateTime);
            this.$emit('change');
        },
        syncDateAndTime() {
            this.dateValue = moment(this.value).format('YYYY-MM-DD');
            this.timeValue = moment(this.value).format('HH:mm:ss');
        }
    },
}
</script>