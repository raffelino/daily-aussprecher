import { test } from "node:test";
import assert from "node:assert/strict";
import { loadApp } from "./load-app.mjs";

function idOf(app, name) {
  const p = app.getState().people.find((x) => x.name === name);
  assert.ok(p, `Person "${name}" nicht gefunden`);
  return p.id;
}

test("parseNames ignoriert Kommentare und Leerzeilen", async () => {
  const app = await loadApp();
  // Spread in den Haupt-Realm: die vm-Sandbox hat ein eigenes Array-Prototyp,
  // deepEqual vergleicht sonst über Realm-Grenzen hinweg als "ungleich".
  assert.deepEqual(
    [...app.parseNames("# Kommentar\nSven\n\n  Mats  \n# noch ein Kommentar\nSigo")],
    ["Sven", "Mats", "Sigo"]
  );
});

test("übersprungene Person fehlt in remainingThisRound, taucht aber nicht in roundOrder auf", async () => {
  const app = await loadApp();
  app.setPeopleFromNames(["Sven", "Mats", "Sigo"]);
  const mats = idOf(app, "Mats");

  app.skipPerson(mats);

  const remaining = app.remainingThisRound().map((p) => p.name).sort();
  assert.deepEqual(remaining, ["Sigo", "Sven"]);
  assert.ok(app.getState().skippedThisRound.includes(mats));
  assert.equal(app.getState().roundOrder.includes(mats), false);
});

test("unskipPerson nimmt eine übersprungene Person wieder in den Pool auf", async () => {
  const app = await loadApp();
  app.setPeopleFromNames(["Sven", "Mats"]);
  const mats = idOf(app, "Mats");

  app.skipPerson(mats);
  assert.equal(app.remainingThisRound().length, 1);

  app.unskipPerson(mats);
  assert.equal(app.remainingThisRound().length, 2);
  assert.equal(app.getState().skippedThisRound.includes(mats), false);
});

test("skipPerson ist ein No-Op für bereits gezogene Personen", async () => {
  const app = await loadApp();
  app.setPeopleFromNames(["Sven"]);
  const sven = idOf(app, "Sven");

  app.draw(); // einzige Person im Pool -> deterministisch Sven
  assert.deepEqual([...app.getState().roundOrder], [sven]);

  app.skipPerson(sven);
  assert.equal(app.getState().skippedThisRound.includes(sven), false);
});

test("Runde mit Skip: übersprungene Person wird nie gezogen, Rest wird vollständig gezogen", async () => {
  const app = await loadApp();
  app.setPeopleFromNames(["Sven", "Mats", "Sigo"]);
  const mats = idOf(app, "Mats");
  const sven = idOf(app, "Sven");
  const sigo = idOf(app, "Sigo");

  app.skipPerson(mats);
  app.draw();
  app.draw();

  assert.equal(app.remainingThisRound().length, 0);
  const order = app.getState().roundOrder;
  assert.equal(order.length, 2);
  assert.deepEqual(new Set(order), new Set([sven, sigo]));
  assert.equal(order.includes(mats), false);

  const last = order[order.length - 1];
  const other = order.find((id) => id !== last);
  assert.equal(app.isClosingPerson(last), true);
  assert.equal(app.isClosingPerson(other), false);
  assert.equal(app.isClosingPerson(mats), false);
});

test("resetRound leert auch skippedThisRound", async () => {
  const app = await loadApp();
  app.setPeopleFromNames(["Sven", "Mats"]);
  const mats = idOf(app, "Mats");

  app.skipPerson(mats);
  assert.equal(app.getState().skippedThisRound.length, 1);

  app.resetRound();
  assert.equal(app.getState().skippedThisRound.length, 0);
  assert.equal(app.remainingThisRound().length, 2);
});

test("Deaktivieren einer übersprungenen Person räumt skippedThisRound auf", async () => {
  const app = await loadApp();
  app.setPeopleFromNames(["Sven", "Mats"]);
  const mats = idOf(app, "Mats");

  app.skipPerson(mats);
  app.toggleActive(mats);

  assert.equal(app.getState().skippedThisRound.includes(mats), false);
});
