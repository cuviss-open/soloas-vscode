const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { scriptRoots, moduleNameForFile, isSingleProjectScript } = require('/tmp/soloas-test-script-roots.js');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'soloas-roots-'));
try {
    fs.writeFileSync(path.join(dir, 'Project.uproject'), JSON.stringify({Plugins: [{Name: 'Disabled', Enabled: false}]}));
    for (const folder of ['Script', 'Plugins/Example/Script', 'Plugins/FeatureMods/Inner/Script', 'FeatureMods/External/Script', 'Plugins/Disabled/Script'])
        fs.mkdirSync(path.join(dir, folder), { recursive: true });
    for (const [name, descriptor] of [['Example', {CanContainContent: true}], ['FeatureMods/Inner', {FeatureMod: true, CanContainContent: true}], ['Disabled', {CanContainContent: true}]])
        fs.writeFileSync(path.join(dir, 'Plugins', name, path.basename(name) + '.uplugin'), JSON.stringify(descriptor));
    const expected = ['Script', 'Plugins/Example/Script', 'Plugins/FeatureMods/Inner/Script', 'FeatureMods/External/Script'].map(p => path.join(dir, p));
    assert.deepStrictEqual(scriptRoots(expected), expected);
    assert.deepStrictEqual(scriptRoots([dir]), [dir]);
    assert.strictEqual(isSingleProjectScript([expected[0]]), true);
    assert.strictEqual(isSingleProjectScript(expected), false);
    assert.strictEqual(isSingleProjectScript([expected[1]]), false);
    const file = path.join(expected[3], 'Sub/Actor.as');
    assert.strictEqual(moduleNameForFile(expected, file), 'Sub.Actor');
    assert.strictEqual(moduleNameForFile([expected[0]], file), '');
    assert.strictEqual(moduleNameForFile([dir], dir + '-other/Bad.as'), '');
    console.log('script root tests passed');
} finally { fs.rmSync(dir, { recursive: true, force: true }); }
