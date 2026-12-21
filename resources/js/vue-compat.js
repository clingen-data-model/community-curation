import Vue, { configureCompat, createApp } from 'vue';

// BootstrapVue's bridge requires MODE 2. Keep migration warnings enabled.
configureCompat({ MODE: 2 });

export { createApp };
export default Vue;
