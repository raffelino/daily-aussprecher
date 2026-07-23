// Minimaler Fake-DOM/localStorage, ausschließlich zum Ausführen des in
// index.html eingebetteten <script> unter Node (siehe load-app.mjs).
// Bewusst schlank gehalten – deckt nur ab, was der App-Code beim
// Initialisieren und bei den getesteten Aktionen tatsächlich anfasst.

function matches(node, selector) {
  if (selector.startsWith(".")) return node._classes.has(selector.slice(1));
  if (selector.startsWith("#")) return node.attributes.id === selector.slice(1);
  return node.tagName === selector;
}

function findInTree(root, selector) {
  for (const child of root.children) {
    if (matches(child, selector)) return child;
    const found = findInTree(child, selector);
    if (found) return found;
  }
  return null;
}

export function createElementStub(tag) {
  const listeners = new Map();
  const node = {
    tagName: tag,
    children: [],
    parentNode: null,
    attributes: {},
    dataset: {},
    style: {},
    value: "",
    checked: false,
    disabled: false,
    hidden: false,
    title: "",
    _classes: new Set(),
    _text: "",
  };

  Object.defineProperties(node, {
    className: {
      get() {
        return [...node._classes].join(" ");
      },
      set(v) {
        node._classes = new Set(String(v).split(/\s+/).filter(Boolean));
      },
    },
    textContent: {
      get() {
        return node._text;
      },
      set(v) {
        node._text = String(v);
        node.children = [];
      },
    },
    innerHTML: {
      get() {
        return node._text;
      },
      set() {
        node._text = "";
        node.children = [];
      },
    },
  });

  node.classList = {
    add: (...cls) => cls.forEach((c) => node._classes.add(c)),
    remove: (...cls) => cls.forEach((c) => node._classes.delete(c)),
    toggle: (c, force) => {
      const next = force === undefined ? !node._classes.has(c) : force;
      next ? node._classes.add(c) : node._classes.delete(c);
      return next;
    },
    contains: (c) => node._classes.has(c),
  };

  node.appendChild = (child) => {
    child.parentNode = node;
    node.children.push(child);
    return child;
  };
  node.append = (...nodes) => nodes.forEach((n) => node.appendChild(n));
  node.remove = () => {
    if (node.parentNode) {
      node.parentNode.children = node.parentNode.children.filter((c) => c !== node);
    }
    node.parentNode = null;
  };
  node.setAttribute = (k, v) => {
    node.attributes[k] = String(v);
  };
  node.getAttribute = (k) => (k in node.attributes ? node.attributes[k] : null);
  node.removeAttribute = (k) => {
    delete node.attributes[k];
  };
  node.addEventListener = (type, handler) => {
    if (!listeners.has(type)) listeners.set(type, []);
    listeners.get(type).push(handler);
  };
  node.removeEventListener = (type, handler) => {
    if (!listeners.has(type)) return;
    listeners.set(type, listeners.get(type).filter((h) => h !== handler));
  };
  node.dispatchEvent = (type, evt = {}) => {
    (listeners.get(type) || []).forEach((h) => h({ target: node, preventDefault() {}, ...evt }));
  };
  node.querySelector = (selector) => findInTree(node, selector);
  node.focus = () => {};

  return node;
}

export function createDomStub() {
  const byId = new Map();

  // #stage enthält im echten Markup statisch ein <span class="label">,
  // auf das render() per querySelector(".label") zugreift, ohne es selbst
  // zu erzeugen. Muss hier vorab nachgebildet werden.
  const stage = createElementStub("div");
  stage.attributes.id = "stage";
  const stageLabel = createElementStub("span");
  stageLabel.className = "label";
  stageLabel.textContent = "Bereit";
  stage.appendChild(stageLabel);
  byId.set("stage", stage);

  const document = {
    getElementById(id) {
      if (!byId.has(id)) {
        const stub = createElementStub("div");
        stub.attributes.id = id;
        byId.set(id, stub);
      }
      return byId.get(id);
    },
    createElement: (tag) => createElementStub(tag),
    createRange: () => ({ selectNodeContents() {} }),
    body: createElementStub("body"),
  };

  const store = new Map();
  const localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };

  return { document, localStorage };
}
