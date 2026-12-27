/* Run "node google-apps-script/check.js" after changing guests.js, foods.js or Code.gs.
   It confirms that the lists match, and tries the script on a pretend sheet. */
const fs = require("fs"), vm = require("vm"), path = require("path"), assert = require("assert");
const read = f => fs.readFileSync(path.join(__dirname, f), "utf8");

function pretendGoogle() {
  const tabs = {}, lock = { held: false, free: true };
  const tab = () => { const cells = []; return { cells,
    getLastRow: () => { let n = cells.length; while (n && !(cells[n - 1] || []).some(v => v !== "" && v !== undefined)) n--; return n; },
    setFrozenRows() {}, clearContents() { cells.length = 0; },
    getRange: (r, c, h = 1, w = 1) => { const range = {
      getValues: () => Array.from({ length: h }, (_, i) => Array.from({ length: w }, (_, j) => (cells[r - 1 + i] || [])[c - 1 + j] ?? "")),
      setValues: v => { assert(lock.held, "written without the lock"); assert(v.length === h && v.every(x => x.length === w), "wrong range size"); v.forEach((x, i) => x.forEach((y, j) => { (cells[r - 1 + i] ??= [])[c - 1 + j] = y; })); return range; },
      clearContent: () => range.setValues(Array.from({ length: h }, () => Array(w).fill(""))), setFontWeight: () => range, setNumberFormat: () => range }; return range; } }; };
  const ui = { ButtonSet: {}, Button: { YES: 1 }, alert: () => 1 };
  const google = vm.createContext({ console: { error() {} },
    SpreadsheetApp: { flush() {}, getUi: () => ui, getActiveSpreadsheet: () => ({ getSheetByName: n => tabs[n] || null, insertSheet: n => (tabs[n] = tab()) }) },
    LockService: { getScriptLock: () => ({ tryLock: () => (lock.held = lock.free), waitLock() { lock.held = true; }, releaseLock() { lock.held = false; } }) },
    ContentService: { MimeType: { JSON: "json" }, createTextOutput: text => ({ text, setMimeType() { return this; } }) } });
  vm.runInContext(read("Code.gs"), google);
  return { tabs, lock, google, post: body => JSON.parse(google.doPost({ postData: { contents: typeof body === "string" ? body : JSON.stringify(body) } }).text) };
}
module.exports = pretendGoogle;

if (require.main === module) {
  const page = vm.runInNewContext(read("../guests.js") + read("../foods.js") + ";JSON.stringify([GUESTS.map(g => g.name), FOODS.map(f => f.name)])");
  const g = pretendGoogle(), [names, foods] = JSON.parse(page);
  assert.deepStrictEqual(JSON.parse(vm.runInContext("JSON.stringify([GUEST_NAMES, FOOD_NAMES])", g.google)), [names, foods], "Code.gs does not match guests.js and foods.js");
  assert(foods.every(f => !f.includes(",")), "food names cannot contain commas");
  const rows = () => g.tabs["Răspunsuri"].cells.slice(1).filter(r => r[0]).map(r => r.slice(0, 3)), totals = () => g.tabs["Totaluri"].cells;
  const [A, B, C] = names, saved = { saved: true };

  for (const [bad, error] of [["nonsense", "invalid"], ["null", "invalid"], [{ name: "Altcineva", answer: "attend", foods: [] }, "name"], [{ name: "__proto__", answer: "attend", foods: [] }, "name"], [{ name: A, answer: "maybe", foods: [] }, "answer"], [{ name: A, answer: "attend", foods: ["=1+1"] }, "foods"], [{ name: A, answer: "attend", foods: foods[0] }, "foods"], [{ name: A, answer: "attend" }, "foods"]])
    assert.deepStrictEqual(g.post(bad), { saved: false, error });
  assert.deepStrictEqual(g.tabs, {}, "a rejected reply must write nothing");

  assert.deepStrictEqual(g.post({ name: A, answer: "attend", foods: [foods[3], foods[1], foods[1]] }), saved);
  assert.deepStrictEqual(g.post({ name: B, answer: "attend", foods: [foods[3]] }), saved);
  assert.deepStrictEqual(g.post({ name: C, answer: "attend", foods: [] }), saved);
  assert.deepStrictEqual(rows(), [[A, "Voi fi acolo", foods[1] + ", " + foods[3]], [B, "Voi fi acolo", foods[3]], [C, "Voi fi acolo", "decide bucătăria"]]);
  assert.deepStrictEqual([totals()[0][1], totals()[1][1], totals()[4], totals()[5], totals().length], [3, 0, [foods[3], 2], [foods[1], 1], 4 + foods.length]);

  assert.deepStrictEqual(g.post({ name: A, answer: "decline", foods: [foods[1]] }), saved);          // changed their mind
  assert.deepStrictEqual(rows()[0], [A, "Nu pot ajunge", ""]); assert.strictEqual(rows().length, 3);
  assert.deepStrictEqual([totals()[0][1], totals()[1][1], totals()[4], totals()[5][1]], [2, 1, [foods[3], 1], 0]);

  g.lock.free = false; assert.deepStrictEqual(g.post({ name: B, answer: "decline", foods: [] }), { saved: false, error: "busy" }); g.lock.free = true;
  assert.strictEqual(rows()[1][1], "Voi fi acolo");
  g.google.deleteAllReplies(); assert.deepStrictEqual([rows().length, totals()[0][1], totals()[1][1]], [0, 0, 0]); assert(!g.lock.held);
  assert.deepStrictEqual(g.post({ name: B, answer: "attend", foods: [] }), saved); assert.strictEqual(rows().length, 1);
  console.log("All good: lists match and the script behaves.");
}
