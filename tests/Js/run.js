const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const webpack = require('webpack');
const config = require('./webpack.config');

// mocha-webpack 2 requires webpack 4. Compile the same specs with webpack 5,
// then hand the bundle to the existing Mocha 5 CLI and existing jsdom setup.
function specs(directory) {
    return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
        const file = path.join(directory, entry.name);
        return entry.isDirectory() ? specs(file) : entry.name.endsWith('.spec.js') ? [file] : [];
    }).sort();
}

const entry = specs(__dirname);
if (!entry.length) throw new Error('No frontend regression specs found');
const output = path.resolve('node_modules/.cache/ccdb-tests');
const compiler = webpack({
    ...config, entry,
    output: { path: output, filename: 'specs.js', library: { type: 'commonjs2' } }
});
compiler.run((error, stats) => {
    compiler.close(closeError => {
        if (error || closeError || stats.hasErrors()) {
            console.error(error || closeError || stats.toString({ all: false, errors: true }));
            process.exitCode = 1;
            return;
        }
        if (stats.hasWarnings()) console.warn(stats.toString({ all: false, warnings: true }));
        const result = spawnSync(process.execPath, [
            require.resolve('mocha/bin/_mocha'), '--require', path.join(__dirname, 'setup.js'),
            path.join(output, 'specs.js'), ...process.argv.slice(2)
        ], { stdio: 'inherit', env: process.env });
        if (result.error) console.error(result.error);
        process.exitCode = result.status === null ? 1 : result.status;
    });
});
