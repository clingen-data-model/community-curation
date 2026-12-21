

/**
 * Import all bootstrap view
 */
// import {BootstrapVue} from 'bootstrap-vue';
// app.use(BootstrapVue);

/**
 * Import Plugins
 */
import {
    ModalPlugin,
    PaginationPlugin,
    PopoverPlugin,
    TablePlugin
} from 'bootstrap-vue';

export default function registerBootstrapVue(app) {
    app.use(ModalPlugin);
    app.use(PaginationPlugin);
    app.use(PopoverPlugin);
    app.use(TablePlugin);
}
