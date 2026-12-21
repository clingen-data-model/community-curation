const mix = require('laravel-mix');
const { CleanWebpackPlugin } = require('clean-webpack-plugin');

mix.setPublicPath('public');
mix.options({ hmrOptions: { host: 'localhost', port: 8081 } });
mix.define({ __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: false });

mix.webpackConfig({
    output: {
        chunkFilename: mix.inProduction() ? 'js/modules/[name].[contenthash].js' : 'js/modules/[name].bundle.js',
        publicPath: '/'
    },
    // Blade supplies the root template, so Vue's runtime-only build is insufficient.
    resolve: { alias: { vue$: '@vue/compat/dist/vue.esm-bundler.js' } },
    plugins: [new CleanWebpackPlugin({
        cleanOnceBeforeBuildPatterns: ['!**/*', 'js/**/*', 'js/modules/*', 'css/**/*']
    })]
});

mix.sass('resources/sass/app.scss', 'public/css').sourceMaps(true, 'inline-source-map');
mix.js('resources/js/app.js', 'public/js').vue({ version: 3, options: { compilerOptions: { compatConfig: { MODE: 2 } } } }).sourceMaps(true, 'inline-source-map');

if (mix.inProduction()) {
    mix.version();
}
