import { cityDescriptions } from "../source-data/city-descriptions.mjs";
import { enforcement, variations } from "../source-data/city-law.mjs";
import { campaignBiographies } from "../source-data/people-biographies.mjs";

export function boxedSetLinks(pages) {
  const numbered = [...new Set(pages)].filter(page => Number.isInteger(page) && page > 0 && page <= 250);
  if (!numbered.length) return "";
  return `<p><strong>Original boxed-set text in your local PDF</strong> ${numbered.map(page =>
    `<a href="#greyhawk-boxed-set-page-${page}">PDF p. ${page}</a>`).join(" · ")}.</p>`;
}

export function shareableText({ page, journal, html }, key, name, description) {
  const handout = journal(key, name, [{
    ...page(key, "description", name, `<p>${html(description)}</p>`),
    ownership: { default: -1 }
  }]);
  return handout;
}

export function cityHandout(builder, location) {
  const [alias, description] = cityDescriptions[location.id];
  return shareableText(builder, `handout/${location.journalKey}`, alias || location.name, description);
}

export function cityReferenceJournals(builder) {
  const { journal, page, html } = builder;
  const lawKey = "journal/greyhawk-law";
  const render = rows => rows.map(([name, text, pages]) =>
    `<h3>${html(name)}</h3><p>${html(text)}</p>${boxedSetLinks(pages)}`).join("");
  const law = journal(lawKey, "Greyhawk · Law and the Watch", [
    page(lawKey, "at-table", "Who responds", `<p>Ask what was seen, whether anyone was harmed, and who called for help. Choose the first responder below, then use the quarter’s arrival time.</p>${render(enforcement)}`),
    page(lawKey, "quarters", "Response by quarter", `<p>Times are the boxed set’s encounter rounds, not a universal dispatch guarantee. These are the 1989 quarter names. For newer campaign labels, use the parent district’s coverage where applicable.</p>${render(variations)}`, 100000)
  ]);
  const profilesKey = "journal/campaign-npc-bios";
  const dossiers = journal(profilesKey, "Campaign Contacts · GM Dossiers", campaignBiographies.map(([name, , notes], index) =>
    page(profilesKey, name, name, `<p>${html(notes)}</p>`, (index + 1) * 100000)));
  const publicKey = "handout/campaign-npc-bios";
  const publicBios = journal(publicKey, "Campaign Contacts · Player Biographies", campaignBiographies.map(([name, bio], index) => ({
    ...page(publicKey, name, name, `<p>${html(bio)}</p>`, (index + 1) * 100000),
    ownership: { default: -1 }
  })));
  return [law, dossiers, publicBios];
}
