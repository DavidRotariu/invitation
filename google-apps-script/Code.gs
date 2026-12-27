/**
 * Saves the guests' replies in the Google Sheet this script is attached to.
 *
 * GUEST_NAMES and FOOD_NAMES must match guests.js and foods.js letter for letter.
 * After ANY change here: Deploy > Manage deployments > pencil > Version: New version > Deploy.
 * Saving the file alone does not update the page that guests use.
 *
 * @OnlyCurrentDoc
 */
const GUEST_NAMES = [
  "Duda",
  "Sefora",
  "Sara",
  "Ioana",
  "Damaris",
  "Elina",
  "Lois",
  "Emily",
  "Denisa",
  "David"
];
const FOOD_NAMES = [
  "Plăcinte pufoase cu brânză și vișine",
  "Pătrățele de foietaj cu legume",
  "Portocale cu cremă și ciocolată",
  "Coronițe de foietaj cu mere",
  "Răsucite cu cașcaval",
  "Coroniță de crenvurști în aluat",
  "Brăduț de foietaj cu Nutella",
  "Guacamole Grinch cu nachos",
  "Mini pizza cu pepperoni",
  "Foietaje cu brânză dulce și zmeură",
  "Pâinici cu usturoi și sos de roșii",
  "Coroniță cu brânzeturi și măsline",
  "Rulouri cu usturoi și cașcaval",
  "Brioșe pizza",
  "Cheesecake cu fistic",
  "Cheesecake cu Oreo",
  "Mini cheesecake cu căpșuni",
  "Fursecuri crăpate cu ciocolată",
  "Mini cheesecake cu fructul pasiunii",
  "Sărățele",
  "Brăduți cu pesto",
  "Fursecuri cu bucăți de ciocolată"
];

const ANSWERS = { attend: "Voi fi acolo", decline: "Nu pot ajunge" };
const NO_CHOICE = "decide bucătăria";
const REPLIES = "Răspunsuri", TOTALS = "Totaluri";
const HEADINGS = ["Nume", "Răspuns", "Preferințe culinare", "Ultima actualizare"];

/* The page sends { name, answer: "attend" or "decline", foods: [names] }. */
function doPost(e) {
  let reply;
  try { reply = JSON.parse(e.postData.contents); } catch (err) { return answer_(false, "invalid"); }
  const problem = check_(reply);
  if (problem) return answer_(false, problem);

  const lock = LockService.getScriptLock();          // one reply at a time
  if (!lock.tryLock(10000)) return answer_(false, "busy");
  try {
    save_(reply);
    updateTotals_();
    SpreadsheetApp.flush();                          // written before the next reply may start
    return answer_(true);
  } catch (err) {
    console.error(err);
    return answer_(false, "server");
  } finally {
    lock.releaseLock();
  }
}

/* Opening the address in a browser only shows that the script is running. */
function doGet() {
  return ContentService.createTextOutput("Porumbelul este la post.");
}

function answer_(saved, error) {
  return ContentService.createTextOutput(JSON.stringify(saved ? { saved } : { saved, error })).setMimeType(ContentService.MimeType.JSON);
}

function check_(r) {
  if (!r || typeof r !== "object") return "invalid";
  if (!GUEST_NAMES.includes(r.name)) return "name";
  if (r.answer !== "attend" && r.answer !== "decline") return "answer";
  if (!Array.isArray(r.foods) || !r.foods.every(f => FOOD_NAMES.includes(f))) return "foods";
  return "";
}

function tab_(name) {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  return book.getSheetByName(name) || book.insertSheet(name);
}

function repliesTab_() {
  const tab = tab_(REPLIES);
  if (tab.getLastRow() === 0) {
    tab.getRange(1, 1, 1, HEADINGS.length).setValues([HEADINGS]).setFontWeight("bold");
    tab.setFrozenRows(1);
  }
  return tab;
}

function readReplies_(tab) {
  const last = tab.getLastRow();
  return last < 2 ? [] : tab.getRange(2, 1, last - 1, HEADINGS.length).getValues();
}

/* A guest who has already replied keeps the same row. */
function save_(r) {
  const tab = repliesTab_(), at = readReplies_(tab).findIndex(row => row[0] === r.name);
  const row = at < 0 ? Math.max(tab.getLastRow(), 1) + 1 : at + 2;
  const foods = r.answer === "decline" ? "" : FOOD_NAMES.filter(f => r.foods.includes(f)).join(", ") || NO_CHOICE;
  tab.getRange(row, 1, 1, HEADINGS.length).setValues([[r.name, ANSWERS[r.answer], foods, new Date()]]);
  tab.getRange(row, HEADINGS.length).setNumberFormat("dd.MM.yyyy HH:mm");
}

function updateTotals_() {
  const rows = readReplies_(repliesTab_()), coming = rows.filter(r => r[1] === ANSWERS.attend);
  const picked = coming.map(r => String(r[2]).split(", "));
  const votes = FOOD_NAMES.map(f => [f, picked.filter(p => p.includes(f)).length]).sort((a, b) => b[1] - a[1]);
  const table = [["Participă", coming.length], ["Nu pot ajunge", rows.filter(r => r[1] === ANSWERS.decline).length], ["", ""], ["Preferințe culinare", "Voturi"], ...votes];
  const tab = tab_(TOTALS);
  tab.clearContents();
  tab.getRange(1, 1, table.length, 2).setValues(table);
  tab.getRange(4, 1, 1, 2).setFontWeight("bold");
}

/* ---------- a small menu in the sheet, for the host only ---------- */
function onOpen() {
  SpreadsheetApp.getUi().createMenu("Porumbel")
    .addItem("Recalculează totalurile", "recalculateTotals")
    .addItem("Șterge toate răspunsurile", "deleteAllReplies").addToUi();
}

function recalculateTotals() {                       // after editing or deleting rows by hand
  locked_(updateTotals_);
}

function deleteAllReplies() {
  const ui = SpreadsheetApp.getUi();
  if (ui.alert("Ștergeți toate răspunsurile?", "Acțiunea golește tabul „Răspunsuri” și totalurile.", ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  locked_(() => {
    const tab = repliesTab_(), last = tab.getLastRow();
    if (last > 1) tab.getRange(2, 1, last - 1, HEADINGS.length).clearContent();
    updateTotals_();
  });
}

function locked_(work) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try { work(); SpreadsheetApp.flush(); } finally { lock.releaseLock(); }
}
