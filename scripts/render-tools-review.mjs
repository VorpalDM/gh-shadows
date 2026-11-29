import { writeFile } from "node:fs/promises";
import { toolGroups, toolSources } from "../source-data/tools-of-the-trade.mjs";

const output = process.argv[2];
if (!output) throw new Error("Usage: node scripts/render-tools-review.mjs OUTPUT.html");
const html = value => String(value).replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);
const key = name => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, "");
const sections = Object.entries(toolGroups).map(([group, tools]) => `<section><h2>${html(group)}</h2>
<ul>${tools.map(([name, price, , sources, use]) => `<li><label><input type="checkbox" value="${key(name)}" data-name="${html(name)}">
<strong>${html(name)}</strong><span>${price} gp</span></label><p>${html(use)}</p>
<small>${sources.map(source => {
  const [title, link] = toolSources[source];
  return `<a href="${html(link)}">${html(title)}</a>`;
}).join(" · ")}</small></li>`).join("")}</ul></section>`).join("");

await writeFile(output, `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Tools of the Trade · Greyhawk Shadows</title>
<style>
:root{color-scheme:light;--ink:#272822;--muted:#56574d;--rule:#d5cbba;--paper:#f6f0e4;--accent:#215a50}
*{box-sizing:border-box} body{margin:0;background:var(--paper);color:var(--ink);font:1rem/1.5 system-ui}
main{max-width:52rem;margin:auto;padding:3rem 1.2rem}h1,h2{font-family:Georgia,serif;line-height:1.05}
h1{font-size:clamp(2.5rem,8vw,4rem);margin:0}h2{font-size:1.8rem;margin:2rem 0 .7rem}
header p,small{color:var(--muted)}ul{list-style:none;margin:0;padding:0}li{border-top:1px solid var(--rule);padding:.65rem 0}
label{display:grid;grid-template-columns:1.2rem 1fr auto;align-items:start;gap:.7rem;cursor:pointer}
input{margin:.3rem 0;accent-color:var(--accent);width:1.05rem;height:1.05rem}li p,li small{margin:.15rem 0 0 1.9rem}
li small{display:block}a{color:var(--accent)}button{background:var(--accent);border:0;color:white;border-radius:.3rem;padding:.55rem .8rem;cursor:pointer;font:inherit}
.actions{position:sticky;top:0;background:var(--paper);display:flex;align-items:center;gap:.85rem;padding:.7rem 0;border-bottom:1px solid var(--rule);flex-wrap:wrap}
button:disabled{opacity:.55;cursor:default}
</style>
<main><header><h1>Tools of the Trade</h1><p>Check the equipment you want in the campaign, then download your selection. Prices and 5e effects are proposals for review.</p></header>
<div class="actions"><button type="button" id="download">Download checked items</button><output aria-live="polite" id="count">0 checked</output></div>
${sections}
</main>
<script>
const checks = Array.from(document.querySelectorAll('input[type=checkbox]'));
const storageKey = 'greyhawk-shadows-tools-017';
let stored = [];
try {
  const value = JSON.parse(localStorage.getItem(storageKey) || '[]');
  if (Array.isArray(value)) stored = value;
} catch {}
for (const check of checks) check.checked = stored.includes(check.value);
const chosen = () => checks.filter(check => check.checked);
function refresh() {
  const selection = chosen();
  document.querySelector('#count').value = selection.length + ' of ' + checks.length + ' checked';
  document.querySelector('#download').disabled = !selection.length;
  try { localStorage.setItem(storageKey, JSON.stringify(selection.map(check => check.value))); } catch {}
}
for (const check of checks) check.addEventListener('change', refresh);
document.querySelector('#download').addEventListener('click', () => {
  const body = '# Greyhawk Shadows equipment selections\\n\\n' + chosen().map(check => '- [x] ' + check.dataset.name).join('\\n') + '\\n';
  const url = URL.createObjectURL(new Blob([body], {type:'text/markdown'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'greyhawk-equipment-selections.md';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
refresh();
</script></html>`, "utf8");
