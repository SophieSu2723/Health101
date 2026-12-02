// Fails if the module content refers to a fact that is not in data/.
// Run after any change to content/ or data/:  npm run check:content
import { loadAll } from "../server/data.mjs";

const d = loadAll();
const flat = (parts) => parts.map((p) => (typeof p === "string" ? p : p.value ?? `<<${p.missing}>>`)).join("");
let facts = 0;
let unverified = 0;
const walk = (node) => {
  if (Array.isArray(node)) node.forEach(walk);
  else if (node && typeof node === "object") {
    if (typeof node.path === "string" && typeof node.file === "string") {
      facts += 1;
      if (!node.verified) unverified += 1;
    } else Object.values(node).forEach(walk);
  }
};
walk(d.module);
walk(d.planCard);

console.log(`Module: ${d.module.flip_cards.length} cards, ${d.module.quiz.length} quiz questions.`);
console.log(`Facts shown in the module and plan card: ${facts} (${unverified} not yet verified against the source).`);
for (const c of d.module.flip_cards) console.log(`  card  ${flat(c.front)}  ->  ${flat(c.back)}`);

if (d.missingTokens.length) {
  console.error(`\nMISSING: content refers to facts that are not in data/: ${d.missingTokens.join(", ")}`);
  process.exit(1);
}
console.log("\nAll content tokens resolve to fields in data/.");
