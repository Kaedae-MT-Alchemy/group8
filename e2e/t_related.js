// "You may also like" cards on a product page open that product.
const L = require('./lib');
const productName = s => (s.match(/text: (?:DIGITAL|PHYSICAL) PRODUCT (.+?)(?: RM |\n)/) || [])[1];
async function scrollDown(page, n = 8) {
  for (let i = 0; i < n; i++) { await page.mouse.move(600, 400); await page.mouse.wheel(0, 500); await page.waitForTimeout(300); }
}
(async () => {
  const { browser, page } = await L.start(1280, 900);
  await L.open(page, '/store', 6000);
  await L.click(page, 'View details', 'button', { wait: 3000 });
  const p1 = productName(await L.text(page));
  console.log('  opened', p1);
  await scrollDown(page);
  await L.expectText(page, 'You may also like', 'related section shown');
  const n = await page.getByRole('button', { name: 'View details' }).count();
  L.check(n >= 1, `related cards have View details (${n})`);
  await L.shot(page, 'related_cards');
  await page.getByRole('button', { name: 'View details' }).first().click();
  await page.waitForTimeout(3000);
  const p2 = productName(await L.text(page));
  console.log('  View details ->', p2);
  L.check(p2 && p2 !== p1, 'related View details opens another product');
  // Tap the card artwork/title area of a related card.
  await scrollDown(page);
  const snap = await L.text(page);
  const rel = [...snap.matchAll(/(DIGITAL DOWNLOAD|PHYSICAL PRODUCT) ([A-Z][^\n]+?)(?: RM|\n)/g)].map(m => m[2].replace(/"/g, '').trim()).filter(x => x !== p2);
  console.log('  related names:', rel.join(' | '));
  if (rel.length) {
    const el = null;
    await page.mouse.click(245, 140);
    await page.waitForTimeout(3000);
    const p3 = productName(await L.text(page));
    console.log('  card tap ->', p3);
    L.check(p3 && p3 !== p2, 'tapping a related card opens it');
  }
  await page.goBack(); await page.waitForTimeout(3000);
  console.log('  back ->', productName(await L.text(page)) || (await L.text(page)).slice(0, 200));
  await browser.close();
  console.log('FAILURES', L.failures());
})();





