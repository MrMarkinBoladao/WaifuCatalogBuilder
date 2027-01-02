# Waifu Catalog Builder

![Version 1.2.9](https://img.shields.io/badge/version-1.2.9-6a3fd1) ![Tests](https://github.com/MrMarkinBoladao/WaifuCatalogBuilder/actions/workflows/testes.yml/badge.svg) ![Site](https://github.com/MrMarkinBoladao/WaifuCatalogBuilder/actions/workflows/site.yml/badge.svg)

A build creator and contractor notebook for Waifu Catalog, based on the [Main Sourcebook (Current/unstable ver.)](https://docs.google.com/document/d/1ILzH_MYYTsS40Dx4YnnqbGiFaHiqVRZD-yJBEz4CnEg/edit). You pick options, the app keeps the balance, and it gives you a text of the build to paste into a conversation with an LLM, which turns it into a roleplay prompt. After chargen, the same page keeps track of the story: missions, worlds, loans, swaps and the fate of every retinue member.

The app is a single HTML page. It runs in the browser, works offline once it is open, and has no server and no tracking. An account is optional: signing in with Google only syncs your saved builds and My characters across devices.

**Use it online:** <https://mrmarkinboladao.github.io/WaifuCatalogBuilder/>

## Source of truth

The only rules reference for this project is the Main Sourcebook linked above. Every option, rule and mechanic comes from it: 330 options in 11 categories, each checked against the document. The one exception is the Specific Waifu Perks, which come from the official *Setting-Specific Supplement*. The Waifu Catalog Interactive is used only for character data (Defense tags) and for importing builds made there, never for rules.

### House rules (off the book)

One part of the app is not from the Main Sourcebook and is not covered by the rule above: the **House rules** tab, in its own group (*Off the book*), after the *After chargen* tabs. It is off by default, and while it is off the app and every build text are exactly as if it did not exist. Its rules are optional rules for your own game. Some are written for this site, a few of them taking their idea from a Waifu Catalog Interactive challenge and rewritten for the Main Sourcebook; others you write yourself. They never change the Sourcebook data in `dados/` or any official option, and the tools that check the data against the book never read them. Like in the BuildFix, each one is just a checkbox with a fixed bonus, a percentage of the build's starting budget, given once at chargen; a button draws the starting world. When a build uses them, they show up apart from the book in the Ledger and in the build text. The text to paste lists them in a *Challenges* block after the starting budget, one line each, under the original English name of the Interactive challenge each one comes from, as the Waifu Catalog Interactive and the BuildFix write their challenges. Their catalog is in [`casa/`](casa/).

## Languages

The language selector at the top (with flags, like in the BuildFix) switches between **Português (Brasil)** and **English (United States)**, and the choice is remembered.

- In **English**, each option shows the original Main Sourcebook text, with every engine warning, requirement and choice translated too.
- In **Portuguese**, each option shows a short summary and a full explanation written by the author of this project, keeping every number, cost, requirement and limit.

## Features

### Building

- **Guided tabs.** Contract, the 11 categories (Intensity, Origin, Heritage, Bindings, Lures, Other Controls, Sanctuaries & Strongholds, Talents, Defenses, Other Perks, Company Services) and Companions, with *Previous / Next* buttons and the real section titles of the document.
- **Contract.** The 655 worlds of the official World Ratings, searchable, with condition and DR; one click fills in the starting world.
- **Danger Rating X.** In Contract, under "How the build starts", pick Danger Rating X (special mode) to start the way the Basic Rules describe it: a Couple's Account with a tier X or Y companion, Intensity starting at 6, the fixed Origin, Binding and Lures, Heritages, Sanctuaries and discretionary budgets (and the ones forfeited by Heritages Banned, No Bindings, Nomad and Lawless), and every free Talent, Defense, Sensory Lure, Tune-Up and the free binding.
- **Always know the balance.** Intensity, budget, loan, gifts, discounts and the cost of each companion are calculated for you. Going below zero is flagged as debt.
- **Search and filter.** A search box, and a button that hides what you cannot buy now (missing requirement or not enough credits).
- **Honest requirements.** Each card says what is missing when you do not meet a requirement yet.
- **One binding at a time.** As the General Binding Rules say, picking a new binding method replaces the old one: it and its expansions leave the build, and the card shows what goes before you click. During chargen the swap is free; after chargen the old binding and its expansions are refunded at 80% of what you paid, and the 20% lost goes to the Notebook's credit modifiers.
- **Companions** from a character search that combines the official *Main Listing* spreadsheet (official tier, about 9,000 characters) with the Waifu Catalog Interactive database (Defense and Dragon tags, about 38,000 characters), or typed in by hand.
- **Waifu Perks.** On a companion's card, buy the Specific Waifu Perks of the official Setting-Specific Supplement (Darkness turns a tier 6 Konjiki no Yami into tier 10, for example). When your origin is a character (Possess, Substitute or Walk-In), you can buy that character's perks for yourself in the origin panel, and in a Couple's Account your partner buys theirs. The cost, the credit refund, the requirements and the final tier are checked, and the perks go to the build text and to the text to paste.
- **Automatic discounts.** Yeet, Slightly Used and Yoink on the purchased companion, the heritage archetype discount and the **Defense Rebates**, which are ticked automatically from each person's tags. Untick one and it stays unticked. Before you buy a Defense, its card shows how much your retinue's rebates take off ("60% off") and the price of each level, with who gives the discount; nothing is bought for you.
- **Undo, redo and Clear build** for every change.

### After chargen

- **Missions.** Each mission has location, scope, category (with an explanation of each one), status and rewards. A completed mission can give credits, IMG tickets, **perks** (added to the build at no cost, with a warning if a requirement is missing) and **companions** (who join the retinue, the People tab and the rebates). A reward can be refused for 80% of its value.
- **Several missions at once.** **Add several** opens one row per mission (name, credits, scope, status, category, IMG, location, notes). A new row copies the scope, status, category and location of the row above, Enter jumps to the next row, a pasted list (one mission per line, e.g. `Mission 1; 10; quick`) fills the rows, and every row can be changed at once. They are saved together, in one undo step, as the same missions the single editor makes.
- **Several companions at once.** In the Companions tab, **Add several** opens one row per companion with the same fields as the single form (name, work, tier, entry, role, master, purchase perk, status). Picking characters in the database search drops each one into the next empty row with work and tier filled in, a new row copies the entry, role, master and status of the row above, a pasted list (one companion per line, e.g. `Rem; Re:Zero; 6; purchase`) fills the rows and takes work and tier from the database when the line does not say, and every row can be changed at once. They are saved together, in one undo step, as the same companions the single form makes, with the same costs and the same Submissive and Yeetable check.
- **Mission generator.** After chargen, the Missions tab builds the Company app's list from your world, retinue, perks and balance, following the Sourcebook: up to 9 missions, 3 accepted at a time, 3 list resets per day with a free slot, one Grand at a time, Quick only in worlds you can access, reward caps by scope, at least one condition, nested objectives that pay a bonus when done, mandatory missions while in debt and the exploration Intensities. Some missions grow out of your story (a companion's homeworld, the aftermath of an earlier mission, a PvP opponent, your Talents and Heritages), and **Accept and edit** opens a mission in the editor to change its objectives, nested objectives and conditions.
- **Intensity rules.** À la carte and Expiring Warranty (Warranty Plan per person, at 40 and 20), No Skill Framework (Template Stacking at 10), Submissive and Yeetable (buy only with Yeet), Snail Mail, Only One Heritage, Ancestral Diversity (one more root per fully bought Heritage), Cash Still Rules (spending the starting budget becomes a loan at 20%), Interest Enforced (loan interest every month, without the Loans waiver) and Intensity Buybacks in the Notebook (500, 1,000, 1,500... per point).
- **Notebook.** Tick *Chargen finished* and the app keeps a snapshot of the build, then lists what changed since. It shows the contract time (month N since chargen) with a **Close the month** button that adds the monthly salary and capture bonus, charges loan interest by the rules and marks the 180 days at month 7. The **Contractor Salary** block shows the contract time in years and months, the salary paid (10,000 USD per month) and the capture bonus (the list prices of each month's captures, with the Waifu Perks they came with; 1 credit = 100 USD, IMG tiers at 1,000 credits per IMG), and the copied build ends with the same three lines. It tracks worlds visited (each new one raising the loan limit), loans (borrow up to the limit, pay any amount or all of it, interest with the Loans waiver unless Interest Enforced), credit adjustments, power swaps and the status of each retinue member (in retinue, sold, dead, exiled, traded away).
- **PvP.** PvP Asset Value and PvP Credit Value following the Other Contractors rules, plus calculators for Invasion, allies and Arranged PvP wagers and prizes.
- **People and tags.** Each person gets their Defense tags from the character bank or from *My characters*; tags can be changed by hand and saved.
- **My characters.** Your own character bank, with tags, to reuse in any build. Tick some characters (or all of them) to make a short code, send it by chat and import it on another device: nothing you already have there is overwritten, identical characters are skipped, and only when a character comes with different details does it ask whether to keep your version, take the imported one or keep both.

### The side panel

- **Ledger.** Every line and subtotal of the balance.
- **Warnings.** Any value the data cannot confirm in the document, any rule not calculated yet and any rule your build breaks. They also go into the exported text, so the LLM sees them too.
- **Build.** The build in the same layout as the Waifu Catalog Interactive's text, ready to paste into the LLM. The *Copy build* button at the top does the same in one click.
- **Text.** The full `wcb/1` format, with every field, to keep or import back exactly as it was.
- **Saves.**
  - Save versions of a build in the browser. The build you are working on is marked *in use*, and the *Save* button at the top (or **Ctrl+S**) writes to it, with a dot when there are unsaved changes.
  - Rename, load, delete or download any version as `.txt`.
  - **Take it to another device:** export a compact code with the exact build (purchases, companions, notebook, missions, tags, PvP), send it by chat and import it on the other device. The import box also accepts the `wcb/1` text and builds copied from the Waifu Catalog Interactive, which are converted to Sourcebook options and re-priced.
  - **Full backup:** one `.json` file with every version. Loading a backup adds its versions to yours and never deletes anything.
  - **Sync across devices:** sign in with Google and your saved builds are the same on your phone, tablet and computer. They are kept in a hidden app folder of your own Google Drive (the `drive.appdata` scope, which cannot see the rest of your Drive). On the first sign-in on each device, the builds already saved there go up and join the others, nothing is deleted and identical builds are not repeated; a build edited on two devices keeps the newest version and saves the other as a copy. While signed in, the open build saves itself after every change and your other devices with the site open follow it within a few seconds; each build shows which device made the last change. My characters sync the same way: creating, editing or deleting a character reaches your other devices on its own, and the same character on two devices (same name and work) becomes one. See [`docs/sincronizacao.md`](docs/sincronizacao.md).

## Running it yourself

You need Node.js 22 or newer. There is nothing to install.

```sh
npm test            # runs all tests (engine, text formats, languages, saves, missions, data checker, page)
npm run montar      # builds the whole app into dist/index.html
npm run validar     # checks the data files
```

Open `dist/index.html` in a browser. The file works without a network connection.

## Project layout

| Folder | What is in it |
| --- | --- |
| [`fonte/`](fonte/) | The app: engine (`motor.js`), text formats (`texto.js`, `build-colar.js`, `interactive.js`), languages (`idiomas.js`), saves, PvP, characters and the interface. |
| [`dados/`](dados/) | One JSON file per category, the character and world banks in `banco/`, and the document texts and translations in `documento/`. |
| [`casa/`](casa/) | The house rules catalog (off the book, see [House rules](#house-rules-off-the-book)). Never read by the data tools. |
| [`docs/`](docs/) | Data schema, build format, special rules and data still to confirm (in Portuguese). |
| [`ferramentas/`](ferramentas/) | The page builder, the data checker, the document watcher and the importers. |
| [`testes/`](testes/) | The test suite. |

## Data

The data schema is described in [`docs/esquema-de-dados.md`](docs/esquema-de-dados.md). The data checker fails if a file breaks the schema, if an option points to something that does not exist, or if a name does not match the document.

Values that could not be confirmed in the text of the document are listed in [`docs/pendencias-de-dados.md`](docs/pendencias-de-dados.md). Rules the schema cannot describe are listed in [`docs/regras-especiais.md`](docs/regras-especiais.md), with their state.

## Automation

- **Testes** runs the tests on every push.
- **Site** publishes the page to GitHub Pages.
- **Banco de personagens** refreshes the Interactive character bank every week from the BuildFix data.
- **Waifu Perks** refreshes the Specific Waifu Perks every week from the official supplement and the Interactive.
- **Vigia** compares the structure of the Main Sourcebook every week and opens an issue when it changes. See [`docs/vigia/LEIA-ME.md`](docs/vigia/LEIA-ME.md).

## Related projects

- [WaifuCatalogBuildFix](https://github.com/MrMarkinBoladao/WaifuCatalogBuildFix): a build checker for the Waifu Catalog Interactive, by the same author. This builder shares its design.

## Contributing

The most useful help is feedback. If you find a wrong number, a rule that is easy to get wrong, or a mechanic you would like to see handled better, open an [issue](https://github.com/MrMarkinBoladao/WaifuCatalogBuilder/issues).

## Disclaimer

This is a fan-made tool and is not officially affiliated with the Waifu Catalog. The rules, options and mechanics belong to the Waifu Catalog and its authors (the Main Sourcebook is by SwiftRosenthal and team). Character data comes from the official Main Listing and the Waifu Catalog Interactive.
