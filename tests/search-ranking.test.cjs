const test = require('node:test');
const assert = require('node:assert/strict');

const item = (id, extra = {}) => ({ id, title: `Yunnan ${id}`, description: '', href: `/${id}`, type: 'page', keywords: [], ...extra });

test('dropdown is the exact prefix of the results page, with travel in catalogue order', async () => {
  const { matchSearchItems } = await import('../src/lib/search-types.ts');
  const entries = [
    item('policy', { title: 'Yunnan' }),
    item('guide', { type: 'article', title: 'Yunnan' }),
    item('driver', { category: 'travel', displayOrder: 100 }),
    item('eight-days', { type: 'journey', displayOrder: 13 }),
    item('custom', { category: 'travel', displayOrder: 0 }),
    item('packages', { category: 'travel', displayOrder: 1 }),
    item('six-days', { type: 'journey', displayOrder: 12 }),
    item('tool', { category: 'tools' }),
    item('unrelated', { title: 'Privacy policy' }),
  ];
  const full = matchSearchItems(entries, 'YUNNAN');
  assert.deepEqual(full.map(x => x.id), ['custom', 'packages', 'six-days', 'eight-days', 'driver', 'guide', 'tool', 'policy']);
  assert.deepEqual(matchSearchItems(entries, 'YUNNAN', 6), full.slice(0, 6));
  assert.deepEqual(matchSearchItems(entries.toReversed(), 'YUNNAN'), full);
});

test('travel priority only applies to matches; non-travel results still rank by relevance', async () => {
  const { matchSearchItems, getSearchCategory } = await import('../src/lib/search-types.ts');
  const entries = [item('tour', { category: 'travel' }), item('privacy', { title: 'Privacy Policy' }), item('privacy-info', { description: 'Privacy policy details' })];
  assert.deepEqual(matchSearchItems(entries, 'privacy policy').map(x => x.id), ['privacy', 'privacy-info']);
  assert.deepEqual(matchSearchItems(entries, '   '), []);
  assert.deepEqual(matchSearchItems(entries, 'nothing matches'), []);
  assert.equal(getSearchCategory(item('visa', { href: '/china-visa-checker' })), 'tools');
});

test('Chinese queries, punctuation and all-term matching work in both search surfaces', async () => {
  const { matchSearchItems } = await import('../src/lib/search-types.ts');
  const entries = [item('tour', { title: '云南私人定制游', category: 'travel', keywords: ['Hidden China Travel'] }), item('guide', { title: '云南旅行指南', type: 'article' })];
  assert.deepEqual(matchSearchItems(entries, '云南').map(x => x.id), ['tour', 'guide']);
  assert.deepEqual(matchSearchItems(entries, 'Hidden China').map(x => x.id), ['tour']);
  assert.deepEqual(matchSearchItems(entries, '云南 隐私'), []);
  assert.deepEqual(matchSearchItems(entries, '  云南！ '), matchSearchItems(entries, '云南'));
});

 test('hyphenated day queries match ordinary duration text', async () => {
 const { matchSearchItems } = await import('../src/lib/search-types.ts');
 assert.equal(matchSearchItems([item('journey', { type: 'journey', keywords: ['6 days'] })], '6-day').length, 1);
 });
