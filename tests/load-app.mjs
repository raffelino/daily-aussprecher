// Lädt den in index.html eingebetteten <script>-Code in einer node:vm-Sandbox
// mit minimalem Fake-DOM (dom-stub.mjs) und liefert das Test-Hook-Objekt
// zurück, das der App-Code selbst am Ende seines <script>-Blocks anbietet
// (nur aktiv, wenn __AUSSPRECHER_TEST__ vor dem Ausführen gesetzt ist).
//
// Single-File-Prinzip bleibt gewahrt: index.html ist weiterhin die einzige
// Quelle für den App-Code, dieser Loader liest sie nur ein.

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { createDomStub } from "./dom-stub.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const INDEX_HTML = path.join(__dirname, "..", "index.html");

function extractScript(html) {
  const match = html.match(/<script>([\s\S]*?)<\/script>/);
  if (!match) throw new Error("Konnte <script> in index.html nicht finden.");
  return match[1];
}

export async function loadApp() {
  const source = extractScript(fs.readFileSync(INDEX_HTML, "utf8"));
  const { document, localStorage } = createDomStub();

  const sandbox = {
    document,
    localStorage,
    console,
    fetch: async () => {
      throw new Error("fetch ist in Tests absichtlich nicht verfügbar.");
    },
    Blob: class {},
    URL: { createObjectURL: () => "", revokeObjectURL: () => {} },
    getSelection: () => ({ removeAllRanges() {}, addRange() {} }),
    __AUSSPRECHER_TEST__: true,
  };
  // window === globalThis, wie im echten Browser.
  sandbox.window = sandbox;

  vm.createContext(sandbox);
  vm.runInContext(source, sandbox, { filename: "index.html" });

  // init() im App-Code ist ein nicht awaiteter async IIFE; einmal die
  // Microtask-Queue leeren lassen, damit loadPeople()/render() durchlaufen.
  await new Promise((resolve) => setImmediate(resolve));

  const hooks = sandbox.__aussprecherTestHooks__;
  if (!hooks) {
    throw new Error(
      "Test-Hooks nicht gefunden – wurde der Hook-Block in index.html entfernt?"
    );
  }
  return hooks;
}
