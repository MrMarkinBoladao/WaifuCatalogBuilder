# Waifu Catalog Builder

![Status: first version](https://img.shields.io/badge/status-first%20version-blue)

A build creator for Waifu Catalog, based on the [Main Sourcebook (Current/unstable ver.)](https://docs.google.com/document/d/1ILzH_MYYTsS40Dx4YnnqbGiFaHiqVRZD-yJBEz4CnEg/edit). You pick options, the app keeps the balance, and it exports a plain text of the build that you can paste into a conversation with an LLM, which turns it into a roleplay prompt.

The app is a single HTML page. It runs in the browser, works offline once it is open, and has no server and no tracking. The interface is available in English and in Portuguese (button at the top right).

**Use it online:** <https://mrmarkinboladao.github.io/WaifuCatalogBuilder/> (published by the `Site` workflow with GitHub Pages).

## Source of truth

The only reference for this project is the Main Sourcebook linked above. Every option, rule and mechanic comes from it. The Waifu Catalog Interactive is not used as a reference.

The app does not contain the text of the document. It has option names, numbers and explanations written by the author of this project, in Portuguese: a short summary of each option and a full explanation that keeps every number, cost, requirement and limit (taken from the author's Portuguese reference, see [`dados/documento/`](dados/documento/)).

## What it does

- **Guided steps.** Numbered tabs with *Previous / Next* buttons, the real section titles of the document (Team Play, Delivery Speed, Mystic Tattoo…) and a full explanation on every option card. Each Intensity clause shows how your starting budget changes before you tick it, and ticking one option of a pick-one group replaces the previous one.
- **Browse and buy.** Tabs for each category (Intensity, Origin, Heritage, Bindings, Lures, Other Controls, Sanctuaries & Strongholds, Talents, Defenses, Other Perks, Company Services), a search box, and a note on what is missing when an option has a requirement you do not meet yet.
- **Always know the balance.** The balance is at the top of the page. Intensity, budget, loan, free gifts, discounts and the cost of each companion are calculated for you, with a ledger that lists every line and every subtotal. Going below zero is flagged as debt.
- **Undo and redo** for every change, and a draft that is kept in the browser while you work.
- **Companions** are typed in (name, work and tier), because the document keeps its character list in a separate spreadsheet.
- **Automatic discounts.** Yeet, Slightly Used and Yoink are ticked on the purchased companion; the heritage archetype discount (Origin tab) and the Defense Rebates (tick who in the retinue has the trait) are worked out by the engine.
- **Build ready to paste.** The *Build* tab gives the build in the same layout as the Waifu Catalog Interactive's text (and the WaifuCatalogBuildFix's corrected version): one section per category, each purchase with its cost and the running balance in brackets, companions as `Name(T5)[buy] from Work`. Copy it and send it to the LLM along with your proposal.
- **Export and import.** The *Text* tab gives you the build as plain text (format `wcb/1`). Importing the same text brings the build back exactly as it was.
- **Saved versions and a full backup.** Save versions of a build in the browser, download any of them as a `.txt`, load them back, and download one `.json` backup with everything. Loading a backup adds its versions to yours and never deletes anything.
- **Contractor notebook after chargen.** Tick *Chargen finished* in the *Notebook* tab and the app keeps a snapshot of the build, then lists what changed since. The notebook tracks worlds visited (searchable from the official World Ratings, each one raising the loan limit by 100), loans and interest, credit modifiers, and the status of each retinue member (in retinue, sold, dead, exiled, traded away).
- **Missions.** The *Missions* tab keeps each mission with location, scope, category, status and rewards. Only completed missions add credits, and they show in the ledger and in the build text as *Mission Rewards*.
- **People and tags.** Each person in the build gets their Defense tags from the character bank or from My characters. Tags can be added or removed by hand, saved back to My characters, and one button ticks every Defense Rebate the tags allow.
- **PvP.** PvP Asset Value and PvP Credit Value following the Main Sourcebook's Other Contractors rules, with who fights, effective tiers at step 4 and Scanned Rides, plus calculators for Invasion (Red Eye Orb), allies (White Eye Orb) and Arranged PvP wagers and prizes.
- **World Ratings.** The *Contract* tab lists the 655 worlds of the official spreadsheet with their condition and DR; one click fills in the starting world.
- **Honest warnings.** Any value the data cannot confirm in the document, any rule the app does not calculate yet, and any rule your build breaks is shown in the app and written into the exported text, so the LLM and you both see it.

## Using the build text

1. Build the character here and open the *Build* tab (or press *Copy the build* at the end of the steps).
2. Copy the text and paste it into a new chat with the LLM, together with your proposal for the story. It reads like the Interactive's export, so the same workflow works.

## Using the exported text

1. Build the character here and open the *Text* tab.
2. Copy the text.
3. Paste it into your request to the LLM that follows the Waifu Catalog protocol. In the author's repository that protocol lives in `waifu-catalog-oficial/`, and the request looks like this: *I want to create a prompt with Waifu Catalog Oficial. My build is this: {{BUILD TEXT}}*

The text format is described in [`docs/formato-da-build.md`](docs/formato-da-build.md). The documents in `docs/` are written in Portuguese.

## Running it yourself

You need Node.js 22 or newer. There is nothing to install.

```sh
npm test            # runs all tests (engine, text format, data checker, page, document watcher)
npm run montar      # builds the whole app into dist/index.html
```

Open `dist/index.html` in a browser. The file works without a network connection.

## Data

The options live in [`dados/`](dados/), one JSON file per category, described in [`docs/esquema-de-dados.md`](docs/esquema-de-dados.md). The data checker (`npm run validar`) fails if a file breaks the schema, if an option points to something that does not exist, or if a name does not match the reference the data was checked against.

Values that could not be confirmed in the text of the document are marked and listed in [`docs/pendencias-de-dados.md`](docs/pendencias-de-dados.md). Rules the schema cannot describe are listed in [`docs/regras-especiais.md`](docs/regras-especiais.md), with their state: calculated or not yet calculated.

Companions can be picked from a character search. It combines the official character spreadsheet (*Waifu Catalog - Main Listing*, imported into `dados/banco/oficial.json`), which takes priority and gives the official tier, with the Waifu Catalog Interactive database (`dados/banco/personagens.json`), which adds Defense and Dragon tags and characters the spreadsheet does not list. See the bank section of [`docs/esquema-de-dados.md`](docs/esquema-de-dados.md).

## Keeping up with the document

A weekly workflow (`Vigia`) compares the structure of the Main Sourcebook with the last version the data was checked against, and opens an issue when it changes. See [`docs/vigia/LEIA-ME.md`](docs/vigia/LEIA-ME.md).

## Related projects

- [WaifuCatalogBuildFix](https://github.com/MrMarkinBoladao/WaifuCatalogBuildFix): a build checker for the Waifu Catalog Interactive, by the same author. It is a separate project and is not a reference for this one.

## Contributing

The most useful help is feedback. If you find a wrong number, a rule that is easy to get wrong, or a mechanic you would like to see handled better, open an [issue](https://github.com/MrMarkinBoladao/WaifuCatalogBuilder/issues).

## Credits and disclaimer

This is a fan-made tool and is not officially affiliated with the Waifu Catalog. The rules, options and mechanics belong to the Waifu Catalog and its authors.

## License

To be defined.
