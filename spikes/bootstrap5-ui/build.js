const fs = require('fs');
const path = require('path');
const webpack = require('webpack');
const { VueLoaderPlugin } = require('vue-loader');
const { spawnSync } = require('child_process');
const mode = process.argv[2] || 'development';
const test = mode === 'test';
const output = path.resolve('node_modules/.cache/ccdb-ui-spike', test ? 'tests' : 'public');
const compiler = webpack({
    mode: mode === 'production' ? 'production' : 'development',
    target: test ? 'node' : 'web', devtool: 'source-map',
    entry: path.resolve(test ? 'contracts.spec.js' : 'demo.js'),
    output: { path: output, filename: 'spike.js' },
    resolve: { extensions: ['.js', '.vue', '.json'], alias: { vue$: require.resolve('vue/dist/vue.esm-bundler.js') } },
    module: { rules: [{ test: /\.vue$/, loader: 'vue-loader', options: { isServerBuild: false } }] },
    plugins: [new VueLoaderPlugin(), new webpack.DefinePlugin({
        __VUE_OPTIONS_API__: true, __VUE_PROD_DEVTOOLS__: false, __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: false
    })],
    node: { __dirname: false, __filename: false }
});
compiler.run((error, stats) => compiler.close(closeError => {
    if (error || closeError || stats.hasErrors()) {
        console.error(error || closeError || stats.toString({ all: false, errors: true }));
        process.exitCode = 1;
        return;
    }
    console.log(stats.toString({ all: false, timings: true, warnings: true }));
    if (test) {
        const result = spawnSync(process.execPath, [require.resolve('mocha/bin/_mocha'), '--require', path.resolve('setup.js'), path.join(output, 'spike.js')], { stdio: 'inherit' });
        process.exitCode = result.status === null ? 1 : result.status;
    } else {
        fs.copyFileSync('index.html', path.join(output, 'index.html'));
        fs.copyFileSync(require.resolve('bootstrap/dist/css/bootstrap.min.css'), path.join(output, 'bootstrap.css'));
        fs.copyFileSync(require.resolve('bootstrap-vue-next/dist/bootstrap-vue-next.css'), path.join(output, 'bootstrap-vue-next.css'));
        console.log('Isolated document: ' + path.join(output, 'index.html'));
    }
}));
