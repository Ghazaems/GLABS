const assert = require('node:assert/strict');
const { gunzipSync } = require('node:zlib');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const {build, deploy} = require('../web/build-data.cjs');
const webConfig = JSON.parse(fs.readFileSync(path.join(__dirname,'../web/vercel.json'),'utf8'));
assert.equal(webConfig.outputDirectory,'dist','build output is published from dist, not the whole web/ source tree');
assert.equal(webConfig.buildCommand,'node build-data.cjs');
assert.equal(webConfig.functions['api/chat.js'].maxDuration,60);
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'glabs-build-test-'));
const write = (name, value) => fs.writeFileSync(path.join(root, name), JSON.stringify(value));
const history = [{date:'2026-10-15',close:105,benchmark:7000}];
const row = {ticker:'AKKU',last_price_date:'2026-10-15',signal:'pantau',score:30,
  price_history:history,volatility:{status:'ok',price_history:history}};
const dashboard = {market_data_date:'2026-10-16',universe_tickers:['AKKU','ABCD'],watchlist:[row],summary:{top_pick:row}};
write('dashboard_data.json',dashboard);
write('purbaya_activity_data.json',{provider:'purbayasadewa.id',method_version:2,market_data_date:'2026-10-16',stocks:{AKKU:{status:'unavailable'},ABCD:{status:'ok',history}}});
const entity = {symbol:'AKKU',history,chart_history:history};
write('sector_rotation_data.json',{modes:{weekly:{stocks:[entity],sectors:[]},daily:{large:'duplicate'}}});
write('rotation_history_data.json',{stocks:[{symbol:'AKKU',prices:history}]});
const annual = { unit:'IDR billions', data:{ 7:[100,90,80] } };
write('fundamental-annual.json',{schema:1,reports:{AKKU:annual,ABCD:{...annual,data:{7:[3,2,1]}}}});
const before = fs.readFileSync(path.join(root,'dashboard_data.json'),'utf8');
build(root);
const read = name => JSON.parse(fs.readFileSync(path.join(root,name),'utf8'));
const overview=read('dashboard_overview.json'),assets=overview.ui_assets;
assert.deepEqual(overview.universe_tickers,dashboard.universe_tickers);
assert.equal(overview.watchlist[0].signal,'pantau');
assert.equal(overview.watchlist[0].last_price_date,'2026-10-15');
assert.equal(overview.watchlist[0].price_history,undefined);
assert.equal(overview.summary.top_pick.volatility.price_history,undefined);
assert.deepEqual(read(assets.details_base+'AKKU.json').stock,row);
assert.deepEqual(read(assets.activity_base+'ABCD.json').stocks.ABCD.history,history);
assert.equal(Object.keys(read(assets.activity_base+'ABCD.json').stocks).length,1);
assert.equal(read(assets.rotation).modes.daily,undefined);
assert.deepEqual(read(assets.rotation).modes.weekly.stocks[0].packed_history,[['2026-10-15',105,7000]]);
assert.equal(fs.readFileSync(path.join(root,'dashboard_data.json'),'utf8'),before);
build(root);
assert.deepEqual(read('dashboard_overview.json').ui_assets,assets,'content addressed assets deterministic');
const dist = path.join(root,'dist');
deploy(root, dist);
assert.ok(!fs.existsSync(path.join(dist,'fundamental-annual.json')), 'combined Fundamental input is excluded from dist');
assert.deepEqual(read('dist/fundamental-data/AKKU.json'),{schema:1,ticker:'AKKU',report:annual});
assert.deepEqual(read('dist/fundamental-data/ABCD.json').report.data[7],[3,2,1]);
assert.ok(fs.existsSync(path.join(dist,'dashboard_overview.json')),'overview published to dist');
assert.ok(!fs.existsSync(path.join(dist,'dashboard_data.json')),'build-only dashboard feed is not published');
assert.ok(!fs.existsSync(path.join(dist,'purbaya_activity_data.json')),'full Purbaya feed is not copied to dist');
for (const name of ['sector_rotation_data.json', 'rotation_history_data.json']) {
  assert.ok(fs.existsSync(path.join(root,name)), `${name} remains a build input`);
  assert.ok(!fs.existsSync(path.join(dist,name)), `${name} is excluded from static output`);
}
const deployedAssets = JSON.parse(fs.readFileSync(path.join(dist,'dashboard_overview.json'),'utf8')).ui_assets;
const unpack = name => JSON.parse(gunzipSync(fs.readFileSync(path.join(dist,name))).toString('utf8'));
assert.equal(deployedAssets.data_extension, '.json.gz.bin');
assert.deepEqual(unpack(deployedAssets.details_base+'AKKU'+deployedAssets.data_extension).stock,row);
assert.deepEqual(unpack(deployedAssets.rotation_history).stocks,
  [{symbol:'AKKU',prices:history}]);
const gitCommit = process.env.VERCEL_GIT_COMMIT_SHA;
try {
  process.env.VERCEL_GIT_COMMIT_SHA = 'a'.repeat(40);
  build(root);
  assert.equal(read('dashboard_overview.json').ui_assets.rotation_audit_base,
    `https://raw.githubusercontent.com/Ghazaems/GLABS/${'a'.repeat(40)}/web/`);
} finally {
  if (gitCommit === undefined) delete process.env.VERCEL_GIT_COMMIT_SHA;
  else process.env.VERCEL_GIT_COMMIT_SHA = gitCommit;
}
assert.deepEqual(unpack(deployedAssets.activity_base+'ABCD'+deployedAssets.data_extension).stocks.ABCD.history,history);
assert.ok(fs.existsSync(path.join(root,'purbaya_activity_data.json')),'Purbaya input stays available for builds');
assert.ok(fs.readFileSync(path.join(root,'dashboard_data.json'),'utf8'),'source feed untouched by deploy');
console.log('Web build preserves exact universe, full histories, signals and real dates; compact overview deterministic; dist excludes build-only feeds.');
