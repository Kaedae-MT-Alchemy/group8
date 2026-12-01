// Stripe Checkout (test mode) end to end against the live build (BASE=http://localhost:8090/).
const L = require('./lib');
async function stripeFill(page, sels, value) {
  for (let t = 0; t < 30; t++) {
    for (const f of page.frames()) {
      for (const sel of sels) {
        const el = f.locator(sel).first();
        if (await el.count().catch(() => 0)) { await el.click(); await el.pressSequentially(value, { delay: 30 }); return; }
      }
    }
    await page.waitForTimeout(1000);
  }
  throw new Error('stripe field not found ' + sels[0]);
}
(async () => {
  const { browser, page } = await L.start(1280, 900);
  await L.signIn(page, 'learner@mtalchemy.demo', 'AlchemyLearner!26');
  console.log('Buy a digital product with Stripe');
  await L.open(page, '/store', 5000);
  await L.click(page, 'Add Emotional Clarity Workbook to cart', 'button', { wait: 800 });
  await L.click(page, 'View cart', 'button', { wait: 2000 });
  await L.click(page, 'Proceed to Checkout', 'button', { wait: 3000 });
  for (const [f, v] of [['Full name', 'Aisha Rahman'], ['Phone', '0123456789'], ['Street address', '12 Jalan Bukit Bintang'], ['City', 'Kuala Lumpur'], ['State', 'WP'], ['Postcode', '55100'], ['Country', 'Malaysia']]) await L.fill(page, f, v);
  await L.click(page, 'Continue to payment', 'button', { wait: 1500 });
  await L.expectText(page, 'Stripe test mode', 'dialog explains Stripe test mode');
  await L.click(page, 'Continue to Stripe', 'button', { wait: 100 });
  await page.waitForURL(/checkout\.stripe\.com/, { timeout: 30000 });
  L.check(true, 'redirected to Stripe Checkout');
  await page.waitForTimeout(4000);
  await L.shot(page, 'stripe_checkout');
  // Stripe-hosted test page: published test card.
  await stripeFill(page, ['#cardNumber', 'input[name=cardnumber]', 'input[name=number]', 'input[placeholder*="Card number"]', 'input[placeholder*="1234"]'], '4242424242424242');
  await stripeFill(page, ['#cardExpiry', 'input[name=exp-date]', 'input[name=expiry]', 'input[placeholder*="MM"]'], '1230');
  await stripeFill(page, ['#cardCvc', 'input[name=cvc]', 'input[placeholder*="code"]', 'input[placeholder*="CVC"]'], '123');
  const name = page.locator('#billingName');
  if (await name.count()) await name.fill('Aisha Rahman');
  const country = page.locator('#billingCountry');
  if (await country.count()) await country.selectOption('MY').catch(() => {});
  const postal = page.locator('#billingPostalCode');
  if (await postal.count() && await postal.isVisible()) await postal.fill('55100');
  await L.shot(page, 'stripe_filled'); await stripeFill(page, ['input[placeholder*="First and last"]', '#billingName'], 'Aisha Rahman'); let paid = false; for (const f of page.frames()) { const b = f.getByRole('button', { name: /^Pay/ }); if (!paid && await b.count().catch(() => 0)) { await b.last().click(); paid = true; } } if (!paid) await page.mouse.click(910, 694);
  await page.waitForURL(/localhost:8090/, { timeout: 60000 });
  await page.waitForTimeout(7000);
  await L.expectText(page, 'Payment successful', 'back in app, payment confirmed via server');
  await L.shot(page, 'stripe_return');
  await L.click(page, 'View order', 'button', { wait: 3000 });
  await L.expectText(page, 'Status: Paid', 'order marked Paid');
  await L.expectText(page, 'Stripe', 'payment method shows Stripe');

  console.log('Cancelled Stripe payment keeps order pending');
  await L.open(page, '/store', 5000);
  await L.click(page, 'Add Emotional Clarity Workbook to cart', 'button', { wait: 800 });
  await L.click(page, 'View cart', 'button', { wait: 2000 });
  await L.click(page, 'Proceed to Checkout', 'button', { wait: 3000 });
  for (const [f, v] of [['Full name', 'Aisha Rahman'], ['Phone', '0123456789'], ['Street address', '12 Jalan'], ['City', 'KL'], ['State', 'WP'], ['Postcode', '55100'], ['Country', 'Malaysia']]) await L.fill(page, f, v);
  await L.click(page, 'Continue to payment', 'button', { wait: 1500 });
  await L.click(page, 'Continue to Stripe', 'button', { wait: 100 });
  await page.waitForURL(/checkout\.stripe\.com/, { timeout: 30000 });
  await page.waitForTimeout(3000);
  const back = page.locator('a[href*="status=cancelled"], [data-testid="business-link"]').first();
  if (await back.count()) await back.click(); else await page.goBack();
  await page.waitForURL(/localhost:8090/, { timeout: 30000 });
  await page.waitForTimeout(6000);
  await L.expectText(page, 'Payment cancelled', 'cancel returns to app');
  await L.expectText(page, 'Try payment again', 'retry offered');
  await browser.close();
  console.log('FAILURES', L.failures());
})();



