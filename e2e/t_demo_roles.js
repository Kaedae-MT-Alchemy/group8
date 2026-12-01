// Demo-day check against the real project: each role edits a profile field in
// the UI, saves, and the change is read back from Firestore, then restored.
const L = require('./lib');
const { execSync } = require('child_process');
const project = 'mtalchemy-ee353';
const token = execSync('gcloud auth print-access-token', { encoding: 'utf8', shell: true }).trim();
const FS = `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/documents`;
const H = { Authorization: `Bearer ${token}`, 'x-goog-user-project': project };
async function userDoc(email, tries = 4) {
  try { return await userDoc1(email); } catch (e) { if (tries <= 1) throw e; await new Promise(r => setTimeout(r, 2000)); return userDoc(email, tries - 1); }
}
async function userDoc1(email) {
  const r = await fetch(`${FS}:runQuery`, { method: 'POST', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'users' }], where: { fieldFilter: { field: { fieldPath: 'email' }, op: 'EQUAL', value: { stringValue: email } } } } }) });
  const j = await r.json();
  const f = j[0]?.document?.fields || {};
  return Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.stringValue ?? v.integerValue ?? v.booleanValue]));
}
// Seeded phone where the seed sets one; trainer/admin get a tidy demo number.
const roles = [
  ['learner', 'AlchemyLearner!26', 'Contact number', '+60 12 345 6789'],
  ['trainer', 'AlchemyTrainer!26', 'Contact number', '+60 11 7239 9249'],
  ['employer', 'AlchemyEmployer!26', 'Phone', '+60 3 1234 5678'],
  ['admin', 'AlchemyAdmin!26', 'Contact number', '+60 11 7239 9249'],
];
(async () => {
  for (const [role, pw, field, restore] of roles) {
    const email = `${role}@mtalchemy.demo`;
    console.log(role, 'phone before:', (await userDoc(email)).phone);
    const { browser, page } = await L.start(1400, 1000);
    await L.signIn(page, email, pw);
    await L.open(page, '/profile', 5000);
    const stamp = '+60 12 999 ' + String(Date.now()).slice(-4);
    await L.fill(page, field, stamp);
    await L.click(page, /^Save/, 'button', { wait: 4000 });
    const doc = await userDoc(email);
    L.check(doc.phone === stamp, `${role}: profile edit saved to Firestore (${doc.phone})`);
    await L.open(page, '/profile', 5000);
    await L.fill(page, field, restore);
    await L.click(page, /^Save/, 'button', { wait: 4000 });
    const back = await userDoc(email);
    L.check(back.phone === restore, `${role}: phone set back (${back.phone})`);
    if (page.errors.length) console.log('  errors:', page.errors.slice(0, 3));
    await browser.close();
  }
  console.log('FAILURES', L.failures());
})();

