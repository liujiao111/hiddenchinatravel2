const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const { JSDOM } = require('jsdom');
const root = path.resolve(__dirname, '..');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, filename);
const load = Module._load;
let emails = [];
let emailError = null;
Module._load = function(name, parent, main) {
  if (name.startsWith('@/')) name = path.join(root, 'src', name.slice(2));
  if (name === 'resend') return { Resend: class { emails = { send: async (message, options) => { emails.push({ message, options }); return { error: emailError }; } }; } };
  return load.call(this, name, parent, main);
};
const a = require('../src/lib/attribution.ts');
const w = require('../src/lib/whatsapp.ts');
const tracking = require('../src/lib/whatsapp-tracking.ts');
const route = require('../src/app/api/whatsapp-click/route.ts');
const ads = 'https://hiddenchinatravel.com/?gclid=test_gclid_123&utm_source=google&utm_medium=cpc&utm_campaign=yunnan_private_tour&utm_term=private_yunnan_tour';
function touch(url = ads, ref = '', now = Date.now()) { return a.createTouch(new URL(url), ref, now); }
function browser(url = ads, ref = '') {
  const dom = new JSDOM('<body></body>', { url, ...(ref ? { referrer: ref } : {}) });
  for (const [key, value] of Object.entries({ window: dom.window, document: dom.window.document, Element: dom.window.Element, MutationObserver: dom.window.MutationObserver, localStorage: dom.window.localStorage, sessionStorage: dom.window.sessionStorage, navigator: dom.window.navigator })) Object.defineProperty(globalThis, key, { configurable: true, value });
  const events = [], requests = [];
  window.gtag = (...args) => events.push(args);
  global.fetch = async (...args) => { requests.push(args); return { ok: true }; };
  // Suppress jsdom's navigation attempt while still checking our capture handler
  // leaves normal native activation intact before the test bubble handler runs.
  document.addEventListener('click', e => e.preventDefault());
  return { dom, events, requests };
}
function anchor(container = document.body, href = w.buildWhatsAppUrl()) {
  const link = document.createElement('a'); link.href = href; link.innerHTML = '<span>Chat</span>'; container.appendChild(link); return link;
}
function click(link) { link.firstChild.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true })); }
function request(body, overrides = {}) {
  return new Request('https://hiddenchinatravel.com/api/whatsapp-click', { method: 'POST', headers: { origin: 'https://hiddenchinatravel.com', 'content-type': 'application/json', 'x-forwarded-for': crypto.randomUUID(), ...overrides }, body: JSON.stringify(body) });
}
function recordBody() { return { lead_id: w.generateLeadId(), attribution: a.updateAttribution(null, touch(), Date.now()), conversion_page: '/journeys/test', whatsapp_location: 'tour_page' }; }

test('Google Ads, braid identifiers and organic search classification', () => {
  assert.equal(touch().source_label, 'Google Ads');
  assert.equal(touch().params.gclid, 'test_gclid_123');
  for (const key of ['gbraid', 'wbraid']) assert.equal(touch(`https://hiddenchinatravel.com/?${key}=x`).medium, 'cpc');
  assert.equal(touch('https://hiddenchinatravel.com/', 'https://www.google.co.uk/search?q=yunnan').source_label, 'Google Organic');
  assert.equal(touch('https://hiddenchinatravel.com/', 'https://www.bing.com/search?q=x').medium, 'organic');
});
test('Direct, Referral, Microsoft Ads, unknown incomplete UTM and Google spoof domain', () => {
  assert.equal(touch('https://hiddenchinatravel.com/').source_label, 'Direct');
  assert.equal(touch('https://hiddenchinatravel.com/', 'https://example.org/page').source_label, 'Referral');
  assert.equal(touch('https://hiddenchinatravel.com/?msclkid=example').source_label, 'Microsoft Ads');
  assert.equal(touch('https://hiddenchinatravel.com/?utm_campaign=abc').source_label, 'Unknown');
  assert.equal(touch('https://hiddenchinatravel.com/', 'https://google.com.evil.test/').source_label, 'Referral');
});
test('AI source: genuine browser referrer is distinguished from UTM-only evidence', () => {
  const tagged = touch('https://hiddenchinatravel.com/?utm_source=chatgpt.com');
  assert.equal(tagged.source_label, 'AI Source (UTM only)');
  assert.equal(tagged.source, 'chatgpt.com');
  assert.equal(tagged.medium, 'unknown');
  assert.deepEqual(tagged.params, {utm_source:'chatgpt.com'});
  const actual = touch('https://hiddenchinatravel.com/', 'https://chatgpt.com/c/link');
  assert.equal(actual.source_label, 'AI Referral (Referrer)');
  assert.equal(actual.medium, 'referral');
  assert.equal(actual.referrer, 'https://chatgpt.com');
  assert.equal(touch('https://hiddenchinatravel.com/', 'https://chatgpt.com.evil.example/page').source_label, 'Referral');
  assert.equal(touch('https://hiddenchinatravel.com/?utm_source=perplexity.ai').source_label, 'AI Source (UTM only)');
  assert.equal(touch('https://hiddenchinatravel.com/', 'https://claude.ai/new').source_label, 'AI Referral (Referrer)');
  assert.equal(touch('https://hiddenchinatravel.com/?gclid=x&utm_source=chatgpt.com').source_label, 'Google Ads');
  assert.equal(touch('https://hiddenchinatravel.com/?utm_source=ordinary-blog').source_label, 'Unknown');
});
test('Meta paid traffic distinguished from ordinary Facebook sharing', () => {
  assert.equal(touch('https://hiddenchinatravel.com/?utm_source=facebook&utm_medium=paid_social').source_label, 'Meta Ads');
  assert.equal(touch('https://hiddenchinatravel.com/?fbclid=test').source_label, 'Organic Social');
});
test('First Touch protected; Direct preserves last marketing source; session records Direct', () => {
  const now = Date.now();
  const first = a.updateAttribution(null, touch(), now);
  const next = a.updateAttribution(first, touch('https://hiddenchinatravel.com/'), now + 1);
  assert.deepEqual(next.first, first.first); assert.deepEqual(next.last, first.last);
  assert.equal(next.session.source_label, 'Direct'); assert.equal(next.expires, first.expires);
});
test('Organic first / Meta last and 90-day expiry reset', () => {
  const now = Date.now();
  const first = a.updateAttribution(null, touch('https://hiddenchinatravel.com/', 'https://google.com/'), now);
  const meta = touch('https://hiddenchinatravel.com/?utm_source=meta&utm_medium=paid_social');
  const next = a.updateAttribution(first, meta, now + 1);
  assert.equal(next.first.source_label, 'Google Organic'); assert.equal(next.last.source_label, 'Meta Ads');
  assert.equal(a.updateAttribution(next, meta, now + 91 * 86400_000).first.source_label, 'Meta Ads');
});
test('Internal referrer and www alias cannot become Referral', () => {
  assert.equal(touch('https://hiddenchinatravel.com/contact', 'https://www.hiddenchinatravel.com/journeys').referrer, '');
});
test('Cookie/localStorage persist across SPA, language changes, module reload and refresh', () => {
  browser(); const first = a.getAttribution();
  assert.ok(document.cookie.includes(a.ATTRIBUTION_KEY)); assert.ok(localStorage.getItem(a.ATTRIBUTION_KEY));
  window.history.pushState({}, '', '/zh/contact');
  assert.deepEqual(a.getAttribution().first, first.first);
  assert.deepEqual(a.getAttribution().last, first.last);
  delete require.cache[require.resolve('../src/lib/attribution.ts')];
  assert.deepEqual(require('../src/lib/attribution.ts').getAttribution().first, first.first);
});
test('Same campaign refresh does not advance last source time; corrupt storage degrades safely', () => {
  browser(); const first = a.getAttribution();
  assert.equal(a.getAttribution().last.time, first.last.time);
  document.cookie = `${a.ATTRIBUTION_KEY}=broken; Path=/`;
  assert.equal(a.getAttribution().first.time, first.first.time);
  localStorage.setItem(a.ATTRIBUTION_KEY, 'not-json');
  assert.doesNotThrow(() => a.getAttribution());
});
test('A single template and high-entropy reference safely URL encode on mobile and desktop', () => {
  const ids = new Set(Array.from({ length: 1000 }, () => w.generateLeadId())); assert.equal(ids.size, 1000);
  for (const platform of ['iPhone Safari', 'Android Chrome', 'Desktop Chrome']) {
    const id = w.generateLeadId(); const url = new URL(w.buildWhatsAppUrl(id));
    assert.equal(url.hostname, 'wa.me', platform); assert.equal(url.pathname, '/817054817149');
    assert.equal(url.searchParams.get('text'), `${w.WHATSAPP_MESSAGE}\n\nRef: ${id}`);
    assert.match(id, /^HCT-\d{8}-[A-F0-9]{16}$/);
    assert.ok(!url.searchParams.get('text').includes('Campaign:'));
    assert.ok(url.searchParams.get('text').includes('private Yunnan trip'));
  }
});
test('Chinese WhatsApp prefill respects language and retains reference', () => {
  const id = w.generateLeadId();
  const zh = new URL(w.buildWhatsAppUrl(id, 'zh')).searchParams.get('text');
  const en = new URL(w.buildWhatsAppUrl(id, 'en')).searchParams.get('text');
  assert.equal(zh, `${w.WHATSAPP_MESSAGE_ZH}\n\nRef: ${id}`);
  assert.equal(en, `${w.WHATSAPP_MESSAGE}\n\nRef: ${id}`);
  assert.ok(zh.includes('同行人数：'));
  assert.ok(en.includes('Number of travelers:'));
});
test('WhatsApp consultation matching excludes social share, another phone, spoof hosts, email and telephone', () => {
  for (const href of ['https://wa.me/?text=share', 'https://wa.me/message/Z6EPA5QSK6HJK1', 'https://wa.me/8618880441791', 'https://wa.me/1234', 'https://evilwhatsapp.com/?phone=8618880441791', 'mailto:joy@example.com', 'tel:123']) assert.equal(w.isConsultationWhatsApp(href), false, href);
  assert.equal(w.isConsultationWhatsApp('https://api.whatsapp.com/send?phone=8618880441791'), false);
  assert.equal(w.isConsultationWhatsApp(w.buildWhatsAppUrl()), true);
});
test('Header, footer, floating, hero, mobile and tour buttons emit one event each without PII', () => {
  const { events, requests } = browser('https://hiddenchinatravel.com/journeys/example?gclid=test');
  const fixtures = [['header', 'site-header', 'header'], ['footer', 'footer', 'footer'], ['div', 'floating-whatsapp', 'floating_button'], ['header', 'journey-hero', 'hero_section'], ['div', 'journey-mobile-cta', 'mobile_button'], ['section', '', 'tour_page']];
  const cleanup = tracking.installWhatsAppTracking();
  for (const [tag, className, location] of fixtures) {
    const container = document.createElement(tag); container.className = className; document.body.appendChild(container);
    const link = anchor(container); if (location === 'floating_button') link.dataset.ctaLocation = 'floating_whatsapp';
    link.target = '_blank'; click(link);
    assert.equal(events.at(-1)[1], 'whatsapp_click'); assert.equal(events.at(-1)[2].whatsapp_location, location);
    assert.equal(link.target, '_blank'); assert.ok(new URL(link.href).searchParams.get('text').includes(events.at(-1)[2].lead_id));
    assert.equal(events.at(-1)[2].lead_type, 'whatsapp_click');
    assert.ok(!/email|phone|name|gclid|text|link_url/i.test(Object.keys(events.at(-1)[2]).join(' ')));
  }
  assert.equal(events.length, 6);
  assert.equal(requests.length, 6);
  for (let i = 0; i < requests.length; i++) {
    const [url, options] = requests[i];
    assert.equal(url, '/api/whatsapp-ref');
    assert.equal(options.method, 'POST');
    assert.equal(options.keepalive, true);
    assert.equal(JSON.parse(options.body).ref, events[i][2].lead_id);
    assert.equal(JSON.parse(options.body).conversion_url, 'https://hiddenchinatravel.com/journeys/example?gclid=test');
  }
  cleanup();
});
test('Fast double clicks deduplicate both the event and reference; share links are not inquiries', () => {
  const { events, requests } = browser(); const cleanup = tracking.installWhatsAppTracking();
  const link = anchor(); click(link); const href = link.href; click(link);
  assert.equal(events.length, 1); assert.equal(requests.length, 1); assert.equal(link.href, href);
  click(anchor(document.body, 'https://wa.me/?text=share')); assert.equal(events.length, 1); cleanup();
});
test('Strict Mode cleanup/remount and SPA dynamic links cannot duplicate click handlers', async () => {
  const { events } = browser(); tracking.installWhatsAppTracking()();
  const cleanup = tracking.installWhatsAppTracking();
  const link = anchor(document.body, w.buildWhatsAppMessageUrl('old'));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(new URL(link.href).searchParams.get('text'), 'old');
  click(link); assert.equal(events.length, 1); cleanup();
});
test('Contact page location and failed click receiver never block normal activation', async () => {
  const { events } = browser('https://hiddenchinatravel.com/zh/contact');
  global.fetch = () => Promise.reject(new Error('network offline'));
  const cleanup = tracking.installWhatsAppTracking(); const link = anchor();
  let blockedByTracker; link.addEventListener('click', event => { blockedByTracker = event.defaultPrevented; });
  click(link); await new Promise(resolve => setImmediate(resolve));
  assert.equal(blockedByTracker, false); assert.equal(events[0][2].whatsapp_location, 'contact_page'); cleanup();
});
test('Explicit analytics denial keeps WhatsApp usable without events, records or tracking storage', () => {
  const { events, requests } = browser(); a.getAttribution();
  window.dataLayer = [['consent', 'default', { analytics_storage: 'denied' }]];
  const cleanup = tracking.installWhatsAppTracking(); const link = anchor(); click(link);
  assert.equal(events.length, 0); assert.equal(requests.length, 0); assert.equal(localStorage.getItem(a.ATTRIBUTION_KEY), null);
  assert.equal(document.cookie.includes(a.ATTRIBUTION_KEY), false); assert.ok(link.href.includes('Ref%3A')); cleanup();
});
test('Retired click receiver never sends an email', async () => {
  process.env.RESEND_API_KEY = 'test'; process.env.ENQUIRY_FROM_EMAIL = 'test@example.com';
  emails = [];
  const response = await route.POST(request(recordBody()));
  assert.equal(response.status, 410);
  assert.equal(emails.length, 0);
});
test('Blocked cookies/localStorage/sessionStorage leave consultation functional', () => {
  const { events } = browser();
  Object.defineProperty(document, 'cookie', { configurable: true, get() { throw new Error('blocked'); }, set() { throw new Error('blocked'); } });
  for (const name of ['localStorage', 'sessionStorage']) Object.defineProperty(globalThis, name, { configurable: true, value: { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }, removeItem() { throw new Error('blocked'); } } });
  const cleanup = tracking.installWhatsAppTracking(); const link = anchor();
  assert.doesNotThrow(() => click(link)); assert.ok(link.href.includes('Ref%3A')); assert.equal(events.length, 1); cleanup();
});
test('Real new-document Direct session preserves marketing touch while recording Direct session', () => {
  browser(); const first = a.getAttribution();
  window.history.pushState({}, '', '/contact');
  Object.defineProperty(window.performance, 'timeOrigin', { configurable: true, value: window.performance.timeOrigin + 100 });
  const next = a.getAttribution();
  assert.equal(next.session.source_label, 'Direct'); assert.deepEqual(next.first, first.first); assert.deepEqual(next.last, first.last);
});
test('Cookie access denied still persists through the independent localStorage fallback', () => {
  browser();
  Object.defineProperty(document, 'cookie', { configurable: true, get() { throw new Error('blocked'); }, set() { throw new Error('blocked'); } });
  const first = a.getAttribution();
  assert.ok(localStorage.getItem(a.ATTRIBUTION_KEY));
  window.history.pushState({}, '', '/zh/contact');
  assert.deepEqual(a.getAttribution().first, first.first);
});

test('Microsoft UET queues only lead goals, without personal data or invented revenue', () => {
  browser();
  const { trackEvent } = require('../src/lib/analytics.ts');
  trackEvent('form_submit_attempt');
  assert.equal(window.uetq, undefined);
  trackEvent('generate_lead', { email: 'private@example.com', value: 1 });
  trackEvent('whatsapp_click', { lead_id: 'private-reference' });
  assert.deepEqual(window.uetq, [
    'event', 'generate_lead', {},
    'event', 'whatsapp_click', {},
  ]);
});

test('Microsoft UET respects explicit analytics denial and works after queue replacement', () => {
  browser();
  const { trackEvent } = require('../src/lib/analytics.ts');
  const events = [];
  window.uetq = { push: (...args) => events.push(args) };
  window.dataLayer = [['consent', 'update', { analytics_storage: 'denied' }]];
  trackEvent('generate_lead');
  assert.deepEqual(events, []);
  window.dataLayer.push(['consent', 'update', { analytics_storage: 'granted' }]);
  trackEvent('generate_lead');
  assert.deepEqual(events, [['event', 'generate_lead', {}]]);
});

// Context must survive tracking: guide downloads and article requests are distinct enquiries.
test('Page-specific WhatsApp context survives normalization, click and reference replacement', async () => {
  const { events } = browser();
  const cleanup = tracking.installWhatsAppTracking();
  const message = 'Hi Joy, I read the Shaxi guide. Please send the Dali PDF.';
  const link = anchor(document.body, w.buildWhatsAppMessageUrl(message));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(new URL(link.href).searchParams.get('text'), message);
  click(link);
  assert.equal(events.length, 1);
  assert.equal(new URL(link.href).searchParams.get('text'), `${message}\n\nRef: ${events[0][2].lead_id}`);
  const replaced = new URL(w.withWhatsAppRef(link.href, 'HCT-20261110-AAAAAAAAAAAAAAAA')).searchParams.get('text');
  assert.equal(replaced, `${message}\n\nRef: HCT-20261110-AAAAAAAAAAAAAAAA`);
  cleanup();
});

test('Ref points to encrypted server-side source details, not visible WhatsApp metadata', () => {
  const store = require('../src/lib/whatsapp-ref-store.ts');
  const now = new Date().toISOString();
  const id = w.generateLeadId();
  const source = { source: 'google', medium:'cpc', source_label:'Google Ads', landing_page:'/private-yunnan-tours', time:now, params:{gclid:'test-click',utm_campaign:'tour'} };
  const record = store.parseWhatsAppSource({
    ref:id, captured_at:now, conversion_url:'https://hiddenchinatravel.com/yunnan-private-driver?gclid=abc&email=private%40example.com',
    whatsapp_location:'hero_section', first:source, last:source, session:source,
  });
  assert.ok(record);
  assert.equal(record.conversion_url,'https://hiddenchinatravel.com/yunnan-private-driver?gclid=abc');
  const ciphertext = store.encryptRecord(record,'vercel_blob_rw_testStore_foobar');
  assert.equal(ciphertext.subarray(0,5).toString(),'HCTR1');
  assert.ok(!ciphertext.toString('utf8').includes('Google Ads'));
  assert.deepEqual(store.decryptRecord(ciphertext,'vercel_blob_rw_testStore_foobar'), record);
  assert.equal(store.parseWhatsAppSource({...record,ref:'fake'}),null);
  assert.equal(store.parseWhatsAppSource({...record,conversion_url:'https://evil.test/?gclid=abc'}),null);
});
test('Ref lookup is authenticated, and returns original source data', async () => {
  const ingest = require('../src/app/api/whatsapp-ref/route.ts');
  const admin = require('../src/app/api/admin/whatsapp-ref-lookup/route.ts');
  const oldToken=process.env.BLOB_READ_WRITE_TOKEN, oldSecret=process.env.WHATSAPP_REF_LOOKUP_SECRET, oldFetch=global.fetch;
  process.env.BLOB_READ_WRITE_TOKEN='vercel_blob_rw_testStore_foobar';
  process.env.WHATSAPP_REF_LOOKUP_SECRET='this-is-a-long-operator-secret-for-tests';
  let stored;
  global.fetch=async (url, options) => {
    if (String(url).startsWith('https://vercel.com/api/blob/')) {
      assert.equal(options.headers['x-vercel-blob-access'], 'private');
      stored=Buffer.from(options.body);
      return new Response('{}',{status:201});
    }
    if (String(url).startsWith('https://testStore.private.blob.vercel-storage.com/')) return new Response(stored,{status:200});
    throw new Error('unexpected mock fetch URL: '+url);
  };
  try {
    const id=w.generateLeadId();
    const record={ref:id,captured_at:new Date().toISOString(),conversion_url:'https://hiddenchinatravel.com/yunnan-private-driver?utm_source=google',whatsapp_location:'floating_button',first:touch(),last:touch(),session:touch()};
    const req=new Request('https://hiddenchinatravel.com/api/whatsapp-ref',{method:'POST',headers:{origin:'https://hiddenchinatravel.com','sec-fetch-site':'same-origin','content-type':'application/json'},body:JSON.stringify(record)});
    assert.equal((await ingest.POST(req)).status,201);
    assert.ok(stored);
    const base='https://hiddenchinatravel.com/api/admin/whatsapp-ref-lookup';
    const denied=await admin.POST(new Request(base,{method:'POST',headers:{'x-ref-lookup-secret':'bad'},body:JSON.stringify({ref:id})}));
    assert.equal(denied.status,401);
    const good=await admin.POST(new Request(base,{method:'POST',headers:{'x-ref-lookup-secret':process.env.WHATSAPP_REF_LOOKUP_SECRET},body:JSON.stringify({ref:id})}));
    assert.equal(good.status,200);
    const result=await good.json();
    assert.equal(result.ref,id);
    assert.equal(result.first.source_label,'Google Ads');
    assert.equal(result.status,'whatsapp_click_unconfirmed');
  } finally {
    global.fetch=oldFetch;
    if(oldToken===undefined) delete process.env.BLOB_READ_WRITE_TOKEN; else process.env.BLOB_READ_WRITE_TOKEN=oldToken;
    if(oldSecret===undefined) delete process.env.WHATSAPP_REF_LOOKUP_SECRET; else process.env.WHATSAPP_REF_LOOKUP_SECRET=oldSecret;
  }
});

test('Operator lookup prioritizes Direct session and labels old ChatGPT UTM attribution as unverified', async () => {
  const admin = require('../src/app/api/admin/whatsapp-ref-lookup/route.ts');
  const html = await (await admin.GET()).text();
  assert.match(html, /<script data-cfasync="false">/);
  const view = new JSDOM(html, {url:'https://hiddenchinatravel.com/api/admin/whatsapp-ref-lookup', runScripts:'dangerously'});
  const win = view.window;
  const now = '2026-11-19T03:10:08.848Z';
  const base = {source:'direct',medium:'none',source_label:'Direct',landing_page:'/',referrer:'',time:now,params:{}};
  const data = {
    ref:'HCT-20261119-ADA8BE8D9E3B4B17',captured_at:now,
    conversion_url:'https://hiddenchinatravel.com/',
    whatsapp_location:'floating_button',status:'whatsapp_click_unconfirmed',
    first:{...base},session:{...base},
    last:{source:'chatgpt.com',medium:'unknown',source_label:'Unknown',landing_page:'/tailor-made-preview',
      referrer:'',time:'2026-11-15T02:00:00.000Z',params:{utm_source:'chatgpt.com'}}
  };
  win.fetch = async () => ({ok:true,json:async()=>data});
  win.document.getElementById('ref').value=data.ref;
  win.document.getElementById('secret').value='test-secret';
  win.document.getElementById('lookup').dispatchEvent(new win.Event('submit',{bubbles:true,cancelable:true}));
  await new Promise(resolve=>setImmediate(resolve));
  const sections=Array.from(win.document.querySelectorAll('#result .detail-section h2')).map(x=>x.textContent);
  assert.deepEqual(sections,['本次访问与咨询行为','历史：首次访问','历史：最近一次可归因来源']);
  const output=win.document.getElementById('result').textContent;
  assert.ok(output.includes('本次会话来源Direct'));
  assert.ok(output.includes('ChatGPT · 仅 UTM 来源标记（未核实实际引荐）'));
  assert.ok(output.includes('/tailor-made-preview'));
  assert.ok(output.includes('2026'));
  assert.ok(output.includes('floating_button'));
  assert.equal(output.includes('ChatGPT · 浏览器引荐来源（Referrer）'),false);
  win.close();
});
test('Custom enquiry email omits empty display fields and compacts first/last attribution without losing parsed data', () => {
  const custom = require(path.join(root, 'src/lib/custom-journey-enquiry.ts'));
  const payload = {name:'Test Traveler',email:'traveler@example.test',whatsapp:'',travelTiming:'',tripLength:'7–8 days',adults:2,children:0,destinations:'',budget:'Please advise',comfort:'Please advise',interests:[],notes:'',website:'',consent:true,requestId:'12345678-1234-1234-1234-123456789abc'};
  const legacy = custom.parseCustomJourneyEnquiry(payload);
  assert.ok(legacy);
  assert.doesNotMatch(custom.enquiryEmailText(legacy), /Travel dates:|Not provided/);
  assert.doesNotMatch(custom.enquiryEmailText(legacy), /Enquiry ID:/);
  assert.equal(legacy.requestId,payload.requestId);
  const first = touch('https://hiddenchinatravel.com/shaxi-ancient-town-guide?utm_source=google&utm_medium=cpc&gclid=test-id');
  const last = touch('https://hiddenchinatravel.com/private-yunnan-tours?utm_source=newsletter&utm_medium=email');
  const attribution = {version:1,first,last,session:last,expires:Date.now()+1000};
  const parsed = custom.parseCustomJourneyEnquiry({...payload, travelTiming:'2027-01',conversionPage:'/private-yunnan-tours',attribution});
  assert.ok(parsed);
  const email = custom.enquiryEmailText(parsed);
  assert.match(email,/Travel dates: 2027-01/);
  assert.match(email,/Source \(browser-reported\): first google \/ cpc/);
  assert.match(email,/last newsletter \/ email/);
  assert.doesNotMatch(email,/gclid=test-id/);
  assert.deepEqual(parsed.attribution,attribution);
  assert.equal(parsed.attribution.first.params.gclid,'test-id');
  assert.match(email,/Submission page: \/private-yunnan-tours/);
  const invalid = custom.parseCustomJourneyEnquiry({...payload,conversionPage:'https://evil.test',attribution:{version:1}});
  assert.ok(invalid);
  assert.equal(invalid.conversionPage,undefined);
  assert.equal(invalid.attribution,undefined);
});

test('Contact panel interactions remain engagement events; only the direct chat link creates a goal on the current page', async () => {
  const { events } = browser();
  const { trackEvent } = require('../src/lib/analytics.ts');
  const cleanup = tracking.installWhatsAppTracking();
  for (const event of ['contact_panel_open', 'contact_qr_view', 'contact_qr_download', 'wechat_id_copy']) {
    trackEvent(event, { cta_location: 'floating_contact', channel: 'wechat' });
  }
  assert.equal(window.uetq, undefined);
  assert.equal(events.filter(e => e[1] === 'whatsapp_click' || e[1] === 'conversion').length, 0);
  const download = anchor(document.body, '/api/qr/whatsapp/contact');
  download.download = 'Joy-whatsapp-QR.jpeg';
  click(download);
  assert.equal(events.length, 4);
  a.getAttribution(); // Capture the landing campaign before SPA navigation.
  window.history.pushState({}, '', '/zh/private-yunnan-tours');
  const link = anchor(document.body, w.buildWhatsAppUrl(undefined, 'zh'));
  link.dataset.ctaLocation = 'floating_whatsapp';
  await new Promise(resolve => setImmediate(resolve));
  click(link);
  const goals = events.filter(e => e[1] === 'whatsapp_click');
  assert.equal(goals.length, 1);
  assert.equal(goals[0][2].conversion_page, '/zh/private-yunnan-tours');
  assert.equal(goals[0][2].whatsapp_location, 'floating_button');
  assert.equal(goals[0][2].first_source, 'google');
  assert.match(new URL(link.href).searchParams.get('text'), /Ref: HCT-/);
  assert.deepEqual(window.uetq, ['event', 'whatsapp_click', {}]);
  cleanup();
});


test('Form attribution Ref is sanitized, stores no contact PII and preserves the original UUID', () => {
  const lead = require('../src/lib/lead-ref.ts');
  const now = Date.now();
  const first = touch('https://hiddenchinatravel.com/?utm_source=google&utm_medium=cpc', '', now);
  const attr = {version:1,first,last:first,session:first,expires:now+90*86400000};
  const originalId = 'a3b806e1-1718-4567-9fea-3216bac1dead';
  const ref = w.generateLeadId();
  const record = lead.prepareFormRecord({ref,conversion_url:'https://hiddenchinatravel.com/yunnan-tour-packages?utm_source=google&email=secret%40example.com',attribution:attr,product_id:'dali-transfer'},
    'https://hiddenchinatravel.com/contact', 'yunnan_package_enquiry', originalId);
  assert.equal(record.ref,ref);
  assert.equal(record.status,'form_submitted');
  assert.equal(record.channel,'form');
  assert.equal(record.form_submission_id,originalId);
  assert.equal(record.form_name,'yunnan_package_enquiry');
  assert.equal(record.product_id,'dali-transfer');
  assert.equal(record.first.source,'google');
  assert.ok(!JSON.stringify(record).includes('secret@example.com'));
  assert.equal(record.conversion_url,'https://hiddenchinatravel.com/yunnan-tour-packages?utm_source=google');
  assert.equal(lead.prepareFormRecord({ref:'invalid'},'https://hiddenchinatravel.com/contact','contact').status,'form_submitted');
});

test('Passive QR events are separated from confirmed form leads and obey the public event allowlist', () => {
  const store = require('../src/lib/whatsapp-ref-store.ts');
  const src = {ref:w.generateLeadId(),captured_at:new Date().toISOString(),conversion_url:'https://hiddenchinatravel.com/zh/contact',
    whatsapp_location:'floating_contact',first:touch(),last:touch(),session:touch()};
  assert.equal(store.parsePassiveSource({...src,status:'qr_view',channel:'whatsapp'}).status,'qr_view');
  assert.equal(store.parsePassiveSource({...src,status:'qr_download',channel:'wechat'}).channel,'wechat');
  assert.equal(store.parsePassiveSource({...src,status:'wechat_id_copy',channel:'wechat'}).status,'wechat_id_copy');
  assert.equal(store.parsePassiveSource({...src,status:'form_submitted',channel:'form'}),null);
  assert.equal(store.parsePassiveSource({...src,status:'wechat_id_copy',channel:'whatsapp'}),null);
});

test('Contact form separates business email from travel attribution and stores only accepted travel enquiries', async () => {
  const route = require('../src/app/api/enquiry/route.ts');
  const oldToken=process.env.BLOB_READ_WRITE_TOKEN, oldKey=process.env.RESEND_API_KEY, oldFrom=process.env.ENQUIRY_FROM_EMAIL, oldFetch=global.fetch;
  const oldEmailError=emailError, oldScreening=process.env.ENQUIRY_SCREENING_ENABLED;
  process.env.ENQUIRY_SCREENING_ENABLED='false';
  process.env.BLOB_READ_WRITE_TOKEN='vercel_blob_rw_testStore_foobar';
  process.env.RESEND_API_KEY='test-resend-key';
  process.env.ENQUIRY_FROM_EMAIL='Hidden China <test@example.com>';
  emailError=null;
  let saved;
  global.fetch=async (url, opts) => {
    if(String(url).startsWith('https://vercel.com/api/blob/')) { saved=Buffer.from(opts.body); return new Response('{}',{status:201}); }
    throw new Error('unexpected fetch '+url);
  };
  try {
    const id=w.generateLeadId();
    const payload={name:'Test Traveler',email:'traveler@example.org',plans:'Please design a private Yunnan tour',interest:'Yunnan Journey',travelWindow:'Within 1 month',allowEmptyPlans:true,
      source:'https://hiddenchinatravel.com/contact',tracking:{ref:id,conversion_url:'https://hiddenchinatravel.com/contact',form_name:'trip_planning_contact'}};
    const invoke=()=>route.POST(new Request('https://hiddenchinatravel.com/api/enquiry',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)}));
    const good=await invoke();
    assert.equal(good.status,200);
    assert.equal((await good.json()).ref,id);
    assert.match(emails.at(-1).message.subject, /^\[Travel Enquiry\]/);
    assert.match(emails.at(-1).message.text, new RegExp('Ref: '+id));
    assert.ok(saved);
    const decoded=require('../src/lib/whatsapp-ref-store.ts').decryptRecord(saved,process.env.BLOB_READ_WRITE_TOKEN);
    assert.equal(decoded.status,'form_submitted');assert.equal(decoded.form_name,'trip_planning_contact');
    assert.ok(!JSON.stringify(decoded).includes('traveler@example.org'));
    saved=undefined;
    const businessPayload = {
      enquiryType: 'business', name: 'Business Contact', email: 'partner@example.org',
      organization: 'Example DMC', organizationWebsite: 'https://example.org',
      message: 'We would like to discuss a supplier partnership.',
      tracking: payload.tracking,
    };
    const sendBusiness = (body) => route.POST(new Request('https://hiddenchinatravel.com/api/enquiry', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
    }));
    const business = await sendBusiness(businessPayload);
    assert.equal(business.status, 200);
    assert.equal((await business.json()).ref, undefined);
    assert.equal(saved, undefined);
    assert.equal(emails.at(-1).message.subject, '[Business Enquiry] Example DMC · Business Contact');
    assert.equal(emails.at(-1).message.replyTo, 'partner@example.org');
    assert.match(emails.at(-1).message.text, /Website: https:\/\/example\.org/);

    const emailCount = emails.length;
    const invalid = await sendBusiness({ ...businessPayload, organization: ' ' });
    assert.equal(invalid.status, 400);
    assert.equal(emails.length, emailCount);
    emailError={name:'error',message:'reject',statusCode:502};
    const bad=await invoke();
    assert.equal(bad.status,502);assert.equal(saved,undefined);
  } finally {
    global.fetch=oldFetch; emailError=oldEmailError;
    if(oldScreening===undefined)delete process.env.ENQUIRY_SCREENING_ENABLED;else process.env.ENQUIRY_SCREENING_ENABLED=oldScreening;
    if(oldToken===undefined)delete process.env.BLOB_READ_WRITE_TOKEN;else process.env.BLOB_READ_WRITE_TOKEN=oldToken;
    if(oldKey===undefined)delete process.env.RESEND_API_KEY;else process.env.RESEND_API_KEY=oldKey;
    if(oldFrom===undefined)delete process.env.ENQUIRY_FROM_EMAIL;else process.env.ENQUIRY_FROM_EMAIL=oldFrom;
  }
});

test('PC WhatsApp QR scan creates a separate phone Ref linked to its parent PC attribution', async () => {
  const store = require('../src/lib/whatsapp-ref-store.ts');
  const route = require('../src/app/api/qr/whatsapp/route.ts');
  const oldToken=process.env.BLOB_READ_WRITE_TOKEN, oldFetch=global.fetch;
  process.env.BLOB_READ_WRITE_TOKEN='vercel_blob_rw_testStore_foobar';
  const parentRef=w.generateLeadId();
  const touchpoint=touch('https://hiddenchinatravel.com/private-yunnan-tours?utm_source=google&utm_medium=cpc');
  const parent={...store.parseWhatsAppSource({ref:parentRef,captured_at:new Date().toISOString(),
    conversion_url:'https://hiddenchinatravel.com/private-yunnan-tours?utm_source=google&utm_medium=cpc',
    whatsapp_location:'floating_contact',first:touchpoint,last:touchpoint,session:touchpoint}),
    status:'qr_view',channel:'whatsapp'};
  const parentBlob=store.encryptRecord(parent,process.env.BLOB_READ_WRITE_TOKEN);
  let scanned;
  global.fetch=async (url,opts) => {
    if(String(url).includes('testStore.private.blob.vercel-storage.com'))return new Response(parentBlob,{status:200});
    if(String(url).includes('https://vercel.com/api/blob/')){scanned=Buffer.from(opts.body);return new Response('{}',{status:201});}
    throw new Error('unexpected fetch '+url);
  };
  try {
    const result=await route.GET(new Request('https://hiddenchinatravel.com/api/qr/whatsapp?ref='+parentRef));
    assert.equal(result.status,307);
    const location=new URL(result.headers.get('location'));
    assert.equal(location.hostname,'wa.me');
    const outboundRef=location.searchParams.get('text').match(/Ref: (HCT-[0-9]{8}-[A-F0-9]{16})/)[1];
    assert.notEqual(outboundRef,parentRef);
    const saved=store.decryptRecord(scanned,process.env.BLOB_READ_WRITE_TOKEN);
    assert.equal(saved.ref,outboundRef);assert.equal(saved.parent_ref,parentRef);
    assert.equal(saved.status,'qr_link_open');assert.equal(saved.first.source,'google');
  }finally{global.fetch=oldFetch;if(oldToken===undefined)delete process.env.BLOB_READ_WRITE_TOKEN;else process.env.BLOB_READ_WRITE_TOKEN=oldToken;}
});


test('AI-screened accepted travel enquiry preserves legacy GA4 and UET goals exactly once', () => {
  const { events } = browser();
  const { trackAcceptedEnquiry } = require('../src/lib/analytics.ts');
  const ref = w.generateLeadId();
  const params = {form_name:'custom_journey_enquiry',lead_id:ref,event_id:'synthetic-event',page_path:'/private-yunnan-tours',lead_type:'tailor_made_journey'};
  trackAcceptedEnquiry({success:true,ref,screeningPending:true},params);
  trackAcceptedEnquiry({success:true,ref,screeningPending:true},params);
  const lead = events.filter(x=>x[1]==='generate_lead');
  assert.equal(lead.length,1);
  assert.deepEqual(lead[0],['event','generate_lead',{currency:'USD',value:1,...params}]);
  assert.deepEqual(events.filter(x=>x[1]==='form_submit_success'),[['event','form_submit_success',params]]);
  assert.deepEqual(window.uetq,['event','generate_lead',{}]);
  assert.equal(window.sessionStorage.getItem('hct:accepted-enquiry:'+ref),'1');
});

test('legacy receipt keeps old event only; invalid, refused or explicit business receipt never counts', () => {
  const {events}=browser();
  const {trackAcceptedEnquiry}=require('../src/lib/analytics.ts');
  const ref=w.generateLeadId();
  for(const receipt of [{ok:true,screeningPending:true},{success:false,ref},{ok:false,ref},{success:true,ref:'invalid'},{ref,screeningPending:true}])trackAcceptedEnquiry(receipt,{form_name:'trip_planning_contact'});
  assert.equal(events.length,0);
  assert.equal(window.uetq,undefined);
  trackAcceptedEnquiry({ok:true,ref},{form_name:'trip_planning_contact',lead_id:ref});
  assert.equal(events.filter(x=>x[1]==='generate_lead').length,1);
  assert.equal(events.filter(x=>x[1]==='form_submit_success').length,0);
  assert.deepEqual(window.uetq,['event','generate_lead',{}]);
});

test('analytics storage denial and analytics script failure do not break accepted enquiry', () => {
  browser();
  const {trackAcceptedEnquiry}=require('../src/lib/analytics.ts');
  window.dataLayer=[['consent','update',{analytics_storage:'denied'}]];
  window.gtag=()=>{throw new Error('blocked analytics')};
  const ref=w.generateLeadId();
  assert.doesNotThrow(()=>trackAcceptedEnquiry({ok:true,ref,screeningPending:true},{form_name:'quick_ask'}));
  assert.equal(window.uetq,undefined);
  assert.equal(window.sessionStorage.getItem('hct:accepted-enquiry:'+ref),null);
});

test('six travel form success paths use the accepted-enquiry dispatcher; business, WhatsApp and checkout stay separate', () => {
  const forms=['contact-form','custom-journey-form','package-enquiry-form','preview-enquiry-form','quick-ask','yunnan-private-driver-booking'];
  for(const name of forms){
    const source=fs.readFileSync(path.join(root,'src/components',name+'.tsx'),'utf8');
    assert.match(source,/trackAcceptedEnquiry\((?:result|data),/);
    assert.doesNotMatch(source,/screeningPending\s*===\s*true\s*\?\s*"form_submit_success"\s*:\s*"generate_lead"/);
    assert.match(source,/!response\.ok/);
  }
  const business=fs.readFileSync(path.join(root,'src/components/business-enquiry-form.tsx'),'utf8');
  assert.doesNotMatch(business,/trackAcceptedEnquiry|generate_lead/);
  const driver=fs.readFileSync(path.join(root,'src/components/yunnan-private-driver-booking.tsx'),'utf8');
  assert.match(driver,/trackEvent\("generate_lead",\s*\{\s*form_name:\s*formName,\s*lead_type:\s*"private_driver_checkout_started"/);
  assert.match(driver,/trackEcommerceEvent\("begin_checkout"/);
});


test('configured direct Google Ads conversion receives exactly one legacy send_to event, never the receipt metric', () => {
  const {events}=browser();
  const modulePath=require.resolve('../src/lib/analytics.ts');
  const priorModule=require.cache[modulePath];
  const keys=['NEXT_PUBLIC_GOOGLE_ADS_ID','NEXT_PUBLIC_GOOGLE_ADS_CONVERSION_LABEL'];
  const original=Object.fromEntries(keys.map(k=>[k,process.env[k]]));
  try{
    process.env[keys[0]]='AW-123456789';
    process.env[keys[1]]='Synthetic_Label';
    delete require.cache[modulePath];
    const {trackAcceptedEnquiry}=require(modulePath);
    const ref=w.generateLeadId(),params={lead_id:ref,event_id:'synthetic-event'};
    trackAcceptedEnquiry({success:true,ref,screeningPending:true},params);
    trackAcceptedEnquiry({success:true,ref,screeningPending:true},params);
    assert.deepEqual(events.filter(x=>x[1]==='conversion'),[['event','conversion',{send_to:'AW-123456789/Synthetic_Label',event_id:'synthetic-event'}]]);
    assert.equal(events.filter(x=>x[1]==='generate_lead').length,1);
    assert.equal(events.filter(x=>x[1]==='form_submit_success').length,1);
  }finally{
    for(const k of keys){if(original[k]===undefined)delete process.env[k];else process.env[k]=original[k];}
    delete require.cache[modulePath];
    if(priorModule)require.cache[modulePath]=priorModule;
  }
});

test('contact and Quick Ask retain the same reference for unchanged retries and guard synchronous double submits',()=>{
  for(const file of ['contact-form','quick-ask']){
    const source=fs.readFileSync(path.join(root,'src/components',file+'.tsx'),'utf8');
    assert.match(source,/if \(submitting\.current \|\| status === "success"\) return/);
    assert.match(source,/submission\.current\?\.fingerprint !== fingerprint/);
    assert.match(source,/const formRef = submission\.current\.ref/);
    assert.match(source,/finally \{\s*submitting\.current = false/);
  }
});

test('email ref preserves existing subject/body, replaces previous ref, and tracks only matched recipient', () => {
  const {events,requests}=browser('https://hiddenchinatravel.com/?utm_source=chatgpt&utm_medium=referral');
  const cleanup=tracking.installWhatsAppTracking();
  const link=anchor(document.body,'mailto:joy.liu@hiddenchinatravel.com?subject=My%20trip&body=Hello');
  click(link);const u=new URL(link.href),subject=u.searchParams.get('subject'),body=u.searchParams.get('body');
  const ref=subject.match(/HCT-\d{8}-[A-F0-9]{16}/)[0];
  assert.ok(subject.startsWith('My trip'));assert.ok(body.startsWith('Hello'));assert.ok(body.includes(ref));
  assert.ok(!tracking.withEmailRef(link.href,w.generateLeadId()).includes(ref));
  assert.equal(events.filter(x=>x[1]==='email_click').length,1);
  assert.equal(requests.length,1);assert.equal(requests[0][0],'/api/whatsapp-ref');
  const payload=JSON.parse(requests[0][1].body);assert.equal(payload.ref,ref);assert.equal(payload.channel,'email');assert.equal(payload.status,'email_click');assert.ok(payload.visitor_id);
  click(anchor(document.body,'mailto:someone@example.com'));assert.equal(requests.length,1);
  cleanup();
});
test('contact passive status and channel validation, visitor ID and QR parent', () => {
  const store=require('../src/lib/whatsapp-ref-store.ts');
  const data={ref:w.generateLeadId(),captured_at:new Date().toISOString(),conversion_url:ads,visitor_id:crypto.randomUUID()};
  for(const [status,channel] of [['email_click','email'],['email_address_copy','email'],['whatsapp_id_copy','whatsapp'],['wechat_id_copy','wechat']]){
    const parsed=store.parsePassiveSource({...data,status,channel});assert.equal(parsed.status,status);assert.equal(parsed.visitor_id,data.visitor_id);
  }
  assert.equal(store.parsePassiveSource({...data,status:'email_click',channel:'wechat'}),null);
  assert.equal(store.parsePassiveSource({...data,status:'qr_link_open',channel:'whatsapp'}),null);
  const parent=w.generateLeadId();assert.equal(store.parsePassiveSource({...data,status:'qr_download',channel:'whatsapp',parent_ref:parent}).parent_ref,parent);
});


test('Gorge transfer WhatsApp CTAs preserve route context and distinct locations in attribution', () => {
  const { events, requests } = browser('https://hiddenchinatravel.com/tiger-leaping-gorge-to-shangri-la?utm_source=google&utm_medium=organic');
  const cleanup = tracking.installWhatsAppTracking();
  for (const location of ['article_gorge_transfer_compare', 'article_gorge_transfer_end']) {
    const link = anchor(document.body, w.buildWhatsAppMessageUrl('Tiger Leaping Gorge to Shangri-La\\nTravel date:'));
    link.dataset.ctaLocation = location;
    click(link);
    const payload = events.at(-1)[2];
    const saved = JSON.parse(requests.at(-1)[1].body);
    assert.equal(payload.whatsapp_location, location);
    assert.equal(payload.cta_location, location);
    assert.equal(payload.page_path, '/tiger-leaping-gorge-to-shangri-la');
    assert.equal(saved.whatsapp_location, location);
    assert.equal(saved.ref, payload.lead_id);
    assert.match(new URL(link.href).searchParams.get('text'), /Tiger Leaping Gorge to Shangri-La/);
    assert.ok(new URL(link.href).searchParams.get('text').includes(payload.lead_id));
  }
  cleanup();
});
