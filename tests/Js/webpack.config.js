const path = require('path');
const { VueLoaderPlugin } = require('vue-loader');

// Test-only compilation: never load Mix's application entry, asset cleanup or manifest plugins.
module.exports = {
    mode: 'development',
    target: 'node',
    devtool: 'inline-source-map',
    resolve: { extensions: ['.js', '.vue', '.json'], alias: { vue$: '@vue/compat/dist/vue.esm-bundler.js' } },
    externals: [function ({ request }, callback) {
        // Keep Node dependencies external, including Vue, so Test Utils and components
        // use one runtime. Relative SFC/application imports still pass through webpack.
        if (/^[@a-zA-Z][^!]*$/.test(request) && !path.isAbsolute(request)) {
            return callback(null, 'commonjs ' + request);
        }
        callback();
    }],
    module: { rules: [
        { test: /\.vue$/, loader: 'vue-loader', options: { isServerBuild: false, compilerOptions: { compatConfig: { MODE: 2 } } } },
        { test: /\.js$/, exclude: /node_modules/, loader: 'babel-loader', options: {
            babelrc: false, configFile: false,
            presets: [['@babel/preset-env', { targets: { node: 'current' }, modules: false }]]
        } },
        { test: /\.(css|scss)$/, loader: path.resolve(__dirname, 'style-stub-loader.js') }
    ] },
    plugins: [new VueLoaderPlugin()],
    node: { __dirname: false, __filename: false }
};

