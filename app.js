(() => {
  "use strict";

  const STORAGE_KEY = "dean_david_bestellung_v1";

  const ORDER_LISTS = [
    { key: "obst_gemuese", title: "Obst & Gemüse" },
    { key: "haupt", title: "Hauptbestellung" }
  ];

  // App-Zustand
  let state = {
    view: "zaehlen",
    area: "kuehlhaus",
    counts: {},  // { [productKey]: "0,5" }
    checked: {}  // { [productKey]: true }
  };

  // DOM-Elemente
  const viewButtons = document.querySelectorAll(".view-btn");
  const areaTabsNav = document.getElementById("area-tabs");
  const areaTabs = document.querySelectorAll(".area-tab");
  const viewZaehlen = document.getElementById("view-zaehlen");
  const viewBestellung = document.getElementById("view-bestellung");
  const countListEl = document.getElementById("count-list");
  const orderContentEl = document.getElementById("order-content");
  const orderBadgeEl = document.getElementById("order-badge");
  const btnReset = document.getElementById("btn-reset");
  const resetDialog = document.getElementById("reset-dialog");
  const dialogCancel = document.getElementById("dialog-cancel");
  const dialogConfirm = document.getElementById("dialog-confirm");

  function getProductKey(product) {
    return `${product.bereich}::${product.name}`;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (!saved || typeof saved !== "object" || Array.isArray(saved)) return;

      const validKeys = new Set(PRODUCTS.map((p) => getProductKey(p)));

      if (saved.counts && typeof saved.counts === "object" && !Array.isArray(saved.counts)) {
        const cleanedCounts = {};
        for (const [key, val] of Object.entries(saved.counts)) {
          if (validKeys.has(key) && (typeof val === "string" || typeof val === "number")) {
            const clean = sanitizeDecimalInput(String(val));
            if (clean !== "") {
              cleanedCounts[key] = clean;
            }
          }
        }
        state.counts = cleanedCounts;
      }

      if (saved.checked && typeof saved.checked === "object" && !Array.isArray(saved.checked)) {
        const cleanedChecked = {};
        for (const [key, val] of Object.entries(saved.checked)) {
          if (validKeys.has(key) && val === true) {
            cleanedChecked[key] = true;
          }
        }
        state.checked = cleanedChecked;
      }

      if (saved.area === "kuehlhaus" || saved.area === "kueche" || saved.area === "getraenke") {
        state.area = saved.area;
      }
    } catch {
      // Falls localStorage blockiert oder defekt ist, mit leerem Zustand starten
    }
  }

  function saveState() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          area: state.area,
          counts: state.counts,
          checked: state.checked
        })
      );
    } catch {
      // Speicherfehler still ignorieren
    }
  }

  // Eingabe bereinigen: nur Ziffern sowie ein Komma oder Punkt zulassen
  function sanitizeDecimalInput(value) {
    const cleaned = value.replace(/[^0-9.,]/g, "");
    let hasSeparator = false;
    let result = "";
    for (const ch of cleaned) {
      if (ch === "," || ch === ".") {
        if (!hasSeparator) {
          hasSeparator = true;
          result += ch;
        }
      } else {
        result += ch;
      }
    }
    return result;
  }

  // Rohen Text in Zahl umwandeln; leer oder ungültig -> null ("nicht gezählt")
  function parseCount(raw) {
    if (raw === undefined || raw === null) return null;
    const trimmed = String(raw).trim();
    if (trimmed === "" || trimmed === "," || trimmed === ".") return null;
    const num = Number(trimmed.replace(",", "."));
    if (!Number.isFinite(num) || num < 0) return null;
    return num;
  }

  // Bestellmenge berechnen: aufrunden, mindestens 0, Rundungsfehler vermeiden
  function calcOrderQty(product) {
    const key = getProductKey(product);
    const ist = parseCount(state.counts[key]);
    if (ist === null) return 0;
    const diff = Math.round((product.soll - ist) * 1e6) / 1e6;
    return Math.max(0, Math.ceil(diff));
  }

  function getOrderItems() {
    const items = [];
    for (const product of PRODUCTS) {
      const qty = calcOrderQty(product);
      if (qty > 0) {
        items.push({
          key: getProductKey(product),
          nr: typeof product.nr === "string" ? product.nr.trim() : "",
          name: product.name,
          einheit: product.einheit || "",
          liste: product.liste,
          qty
        });
      }
    }
    return items;
  }

  function hasAnyCountedProduct() {
    return PRODUCTS.some((p) => parseCount(state.counts[getProductKey(p)]) !== null);
  }

  function updateOrderBadge() {
    const count = getOrderItems().length;
    orderBadgeEl.textContent = String(count);
    orderBadgeEl.hidden = count === 0;
  }

  function formatNumberDE(num) {
    return String(num).replace(".", ",");
  }

  // Ansicht 1: Zählen rendern
  function renderCountList() {
    const areaProducts = PRODUCTS.filter((p) => p.bereich === state.area);
    countListEl.innerHTML = "";

    areaProducts.forEach((product, index) => {
      const key = getProductKey(product);
      const savedValue = state.counts[key] ?? "";

      const li = document.createElement("li");

      const rowLabel = document.createElement("label");
      rowLabel.className = "count-row";

      const info = document.createElement("div");
      info.className = "count-info";

      const nameEl = document.createElement("span");
      nameEl.className = "product-name";
      nameEl.textContent = product.name;

      const einheitSuffix = product.einheit ? ` ${product.einheit}` : "";

      const sollEl = document.createElement("span");
      sollEl.className = "product-soll";
      sollEl.textContent = `Soll: ${formatNumberDE(product.soll)}${einheitSuffix}`;

      info.append(nameEl, sollEl);

      const input = document.createElement("input");
      input.type = "text";
      input.inputMode = "decimal";
      input.autocomplete = "off";
      input.autocorrect = "off";
      input.spellcheck = false;
      input.enterKeyHint = index < areaProducts.length - 1 ? "next" : "done";
      input.className = "count-input";
      input.placeholder = "Ist";
      input.value = savedValue;
      input.setAttribute("aria-label", `${product.name} Ist-Bestand (Soll ${formatNumberDE(product.soll)}${einheitSuffix})`);

      if (parseCount(savedValue) !== null) {
        input.classList.add("has-value");
      }

      input.addEventListener("input", () => {
        const clean = sanitizeDecimalInput(input.value);
        if (input.value !== clean) {
          input.value = clean;
        }

        if (clean === "") {
          delete state.counts[key];
          delete state.checked[key];
        } else {
          if (state.counts[key] !== clean) {
            delete state.checked[key];
          }
          state.counts[key] = clean;
        }

        input.classList.toggle("has-value", parseCount(clean) !== null);
        saveState();
        updateOrderBadge();
      });

      // Mit "Weiter" / Enter direkt zum nächsten Produkt springen
      input.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          const allInputs = countListEl.querySelectorAll(".count-input");
          const next = allInputs[index + 1];
          if (next) {
            next.focus();
            next.select();
          } else {
            input.blur();
          }
        }
      });

      // Beim Antippen vorhandenen Wert leicht überschreibbar machen
      input.addEventListener("focus", () => {
        if (input.value !== "") {
          setTimeout(() => input.select(), 0);
        }
      });

      rowLabel.append(info, input);
      li.appendChild(rowLabel);
      countListEl.appendChild(li);
    });
  }

  // Ansicht 2: Bestellung rendern
  function renderOrderView() {
    const items = getOrderItems();
    orderContentEl.innerHTML = "";

    if (items.length === 0) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = hasAnyCountedProduct()
        ? "Alles ausreichend vorhanden – aktuell muss nichts bestellt werden."
        : "Noch keine Artikel zu bestellen. Zähle zuerst die Bestände unter „Zählen“.";
      orderContentEl.appendChild(empty);
      return;
    }

    for (const group of ORDER_LISTS) {
      const groupItems = items.filter((item) => item.liste === group.key);
      if (groupItems.length === 0) continue;

      const section = document.createElement("section");
      section.className = "order-group";

      const heading = document.createElement("h2");
      heading.className = "order-heading";
      heading.textContent = group.title;

      const ul = document.createElement("ul");
      ul.className = "order-list";

      for (const item of groupItems) {
        const isChecked = Boolean(state.checked[item.key]);

        const li = document.createElement("li");
        li.className = isChecked ? "order-item checked" : "order-item";
        li.setAttribute("role", "checkbox");
        li.setAttribute("aria-checked", String(isChecked));
        li.tabIndex = 0;

        const textSpan = document.createElement("span");
        textSpan.className = "order-text";

        if (item.nr) {
          const nrSpan = document.createElement("span");
          nrSpan.className = "order-nr";
          nrSpan.textContent = `${item.nr} · `;
          textSpan.appendChild(nrSpan);
        }

        const nameNode = document.createTextNode(`${item.name} — `);
        const qtySpan = document.createElement("span");
        qtySpan.className = "order-qty";
        qtySpan.textContent = item.einheit ? `${item.qty} ${item.einheit}` : String(item.qty);
        textSpan.append(nameNode, qtySpan);

        const checkSpan = document.createElement("span");
        checkSpan.className = "order-check";
        checkSpan.setAttribute("aria-hidden", "true");
        checkSpan.textContent = "✓";

        const toggleItem = () => {
          const nextChecked = !Boolean(state.checked[item.key]);
          if (nextChecked) {
            state.checked[item.key] = true;
          } else {
            delete state.checked[item.key];
          }
          li.classList.toggle("checked", nextChecked);
          li.setAttribute("aria-checked", String(nextChecked));
          saveState();
        };

        li.addEventListener("click", toggleItem);
        li.addEventListener("keydown", (event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            toggleItem();
          }
        });

        li.append(textSpan, checkSpan);
        ul.appendChild(li);
      }

      section.append(heading, ul);
      orderContentEl.appendChild(section);
    }
  }

  function switchView(nextView) {
    state.view = nextView;
    const isZaehlen = nextView === "zaehlen";

    viewZaehlen.hidden = !isZaehlen;
    viewBestellung.hidden = isZaehlen;
    areaTabsNav.hidden = !isZaehlen;

    viewButtons.forEach((btn) => {
      const active = btn.dataset.view === nextView;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    if (isZaehlen) {
      renderCountList();
    } else {
      renderOrderView();
    }

    window.scrollTo(0, 0);
  }

  function switchArea(nextArea) {
    state.area = nextArea;
    areaTabs.forEach((tab) => {
      const active = tab.dataset.area === nextArea;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
    });
    saveState();
    renderCountList();
    window.scrollTo(0, 0);
  }

  function resetAll() {
    state.counts = {};
    state.checked = {};
    saveState();
    updateOrderBadge();
    if (state.view === "bestellung") {
      renderOrderView();
    } else {
      renderCountList();
    }
  }

  // Event-Listener registrieren
  viewButtons.forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  });

  areaTabs.forEach((tab) => {
    tab.addEventListener("click", () => switchArea(tab.dataset.area));
  });

  btnReset.addEventListener("click", () => {
    if (typeof resetDialog.showModal === "function") {
      resetDialog.showModal();
    } else if (window.confirm("Alle gezählten Bestände und abgehakten Zeilen wirklich löschen?")) {
      resetAll();
    }
  });

  dialogCancel.addEventListener("click", () => {
    resetDialog.close();
  });

  dialogConfirm.addEventListener("click", () => {
    resetDialog.close();
    resetAll();
  });

  resetDialog.addEventListener("click", (event) => {
    if (event.target === resetDialog) {
      resetDialog.close();
    }
  });

  // Initialisierung
  loadState();
  areaTabs.forEach((tab) => {
    const active = tab.dataset.area === state.area;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
  });
  updateOrderBadge();
  renderCountList();
})();
