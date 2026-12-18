// Produktliste in exakter Laufreihenfolge (ab Tür von links nach rechts).
// Zum Bearbeiten einfach Zeilen hinzufügen, ändern oder verschieben.
//
// Felder je Produkt:
// - name:    Bezeichnung des Artikels
// - soll:    Fester Tages-Zielbestand
// - bereich: "kuehlhaus" | "kueche" | "getraenke"
// - liste:   "obst_gemuese" | "haupt"

const PRODUCTS = [
  // --- Kühlhaus ---
  { name: "Eisberg",       soll: 6, bereich: "kuehlhaus", liste: "obst_gemuese" },
  { name: "Rucola",        soll: 4, bereich: "kuehlhaus", liste: "obst_gemuese" },
  { name: "Cherrytomaten", soll: 3, bereich: "kuehlhaus", liste: "obst_gemuese" },
  { name: "Avocado",       soll: 4, bereich: "kuehlhaus", liste: "obst_gemuese" },
  { name: "Frischkäse",    soll: 6, bereich: "kuehlhaus", liste: "haupt" },
  { name: "Hähnchen",      soll: 5, bereich: "kuehlhaus", liste: "haupt" },

  // --- Küche ---
  { name: "Bowls",         soll: 4, bereich: "kueche",    liste: "haupt" },
  { name: "Servietten",    soll: 3, bereich: "kueche",    liste: "haupt" },
  { name: "Kaffeebecher",  soll: 2, bereich: "kueche",    liste: "haupt" },
  { name: "Sweet Cups",    soll: 4, bereich: "kueche",    liste: "haupt" },

  // --- Getränke ---
  { name: "Eistee",        soll: 5, bereich: "getraenke", liste: "haupt" },
  { name: "Wasser",        soll: 6, bereich: "getraenke", liste: "haupt" }
];
