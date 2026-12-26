# African AI policy tracker

Which of the 55 African Union member states have a national AI policy, what each policy says and commits to, and the source behind every status.

**Live site:** https://ai-policy-adoption-in-africa-tracke.vercel.app

![The map of Africa, coloured by how far each country's AI policy has got](docs/overview.png)

Other trackers often contradict each other. This one shows, for every country, where the status comes from, how it was checked, when it was last checked, and where other sources say something different.

## What it does

- **More for each country.** World Bank figures on electricity, mobile, broadband, literacy, higher education and research, and which countries are listed with three international AI agreements.
- **Map and list.** 55 countries by policy status, AI bills and laws, data protection law, internet use or the African Union's data convention. Search ignores accents and knows other names, such as Ivory Coast or RDC.
- **Topics.** What 16 policies say on 14 topics, such as health, jobs and African languages. Every summary has the policy's own words under it and a link to the page.
- **Commitments.** 44 commitments with a target date, from 11 policies, and what public sources show about the ones whose date has passed.
- **AI bills and laws.** Bills, drafts and plans for laws about AI, each with its source, on the map and on each country's page.
- **Search inside the documents.** 18 documents and 1,247 pages in English, French, Portuguese, Arabic and Amharic. A search for "women" also finds "femmes", "mulheres", "المرأة" and "ሴቶች".
- **Compare.** Up to three countries side by side.
- **Addresses you can share.** Every country, topic, search and comparison has its own, such as `/countries/kenya`, `/topics/health` or `/compare/kenya/ghana`. Links to the first version, such as `#kenya`, still work.
- **Open data.** Four CSV files and a JSON API.

![What 16 policies say, topic by topic](docs/topics.png)

## How it is built

| Part | Built with |
| --- | --- |
| Pages (`web/`) | Next.js, React, TypeScript, Tailwind CSS, and three.js for the raised map |
| API (`server/`) | NestJS and TypeScript |
| Shared types and calculations (`shared/`) | TypeScript, used by the pages, the API, the tools and the tests |
| Tests | Vitest for the code and the API, Playwright for the pages |

The pages are built ahead of time from the data, so they open quickly on a slow connection. The API searches the 1,247 pages of policy text and makes the CSV files. Both run in one Vercel project, set up in `vercel.json`.

## Run it

You need [Node.js](https://nodejs.org) 22.18 or newer.

```
npm install
npm run dev         # open http://localhost:3000
npm run check       # check the data
npm test            # test the calculations, the tools and the API
npm run build       # build everything
npm run links       # open every link and report broken or changed ones
```

To test the pages in a browser, build them with the address of the local API first:

```
npx playwright install chromium
API_URL=http://localhost:3001 npm run build
npm run test:pages
```

## The API

| Address | What it gives |
| --- | --- |
| `/api/countries`, `/api/countries/kenya` | Every country, or one, with its laws and figures |
| `/api/topics` | What each policy says, by topic |
| `/api/commitments`, `/api/ai-laws`, `/api/changes` | The other records |
| `/api/search?q=women&country=kenya` | Pages of the policies that have the words, in any of the five languages |
| `/api/downloads/countries.csv` | A CSV file. Also `topics`, `commitments` and `ai-laws` |

## How mistakes are caught

- `npm run check` fails if a record has no source, date or check level, if a published policy has no link to its text, or if a disagreement is not explained.
- It also looks up every original quote, word for word, on the page it names.
- When a target date passes, the site marks that commitment as "Date passed since the last check", and `npm run check` lists it.
- Every Monday, GitHub Actions opens every link. It opens an issue if a link is broken, a policy file was replaced, or a commitment has fallen due.

## Update the data

**A country.** Edit its record in `data/countries.json` and set `last_checked` to today. If something important happened, add it to the top of `data/changes.json`. Leave `second_check` empty until a second source confirms the status, the date and who acted. The site marks the country until then.

**A new policy document.**

1. Save the PDF as `<id>.pdf`, for example `kenya.pdf`, in a folder of its own.
2. Add its record to `data/texts.json`, and its link to `policy_text_url` in `data/countries.json`.
3. Run `python3 tools/build_text.py <folder>`. It takes the text out of the PDF, removes headers and page numbers, and joins words that were split across lines. It needs `pdftotext`, and `pypdf` for Arabic.
4. Add its topics to `data/topics.json` and its commitments to `data/commitments.json`.

**An AI bill or law.** Open its source, then add or edit its record in `data/ai-laws.json`. `stage` is `law`, `bill` or `planned`, as defined in `shared/src/config.ts`. `date` is the latest step found, and `text` says what happened.

**A commitment whose date has passed.** Look for a public update, then set `result`, `found`, `evidence` and `last_checked`.

Run `npm test` at the end.

## How it is organised

| Folder | What is in it |
| --- | --- |
| `data/` | The records, one file per subject, and the policy texts in `data/text/` |
| `shared/` | Types, labels and calculations. `config.ts` holds the settings and definitions |
| `server/` | The API: countries, records, search and downloads |
| `web/` | The pages in `src/app/`, and what they are made of in `src/components/` |
| `tools/` | Data checks, link checks, and the text and map scripts |
| `.github/workflows/` | Runs the tests on every change, and the weekly check |

## Data

`countries.json` has one record per country:

| Field | Meaning |
| --- | --- |
| `status` | One of six stages, defined in `shared/src/config.ts` |
| `key_date` | Date of the latest step found: year, month or full date |
| `event` | What happened on that date |
| `policy_text_url` | The policy itself, if it is online |
| `source_url` | The page the status rests on |
| `check_level` | The strongest kind of source that was opened |
| `trackers_disagree` | `Yes` if one source says a strategy is in place and another says it is not |
| `notes` | What each side says, and other useful details |

`topics.json` has the list of topics and, for each policy, one entry per topic:

| Field | Meaning |
| --- | --- |
| `level` | `plan`: lists a goal, project, rule or specific use. `mention`: names the topic without a step of its own. `none`: nothing was found |
| `text` | One or two sentences in plain English |
| `page` | The page of the PDF, counted from its first page, not the printed number |
| `quote` | The original words on that page, in one or more parts |
| `reported` | Something from the news that the document does not say, with its link |

`commitments.json` has one record per commitment:

| Field | Meaning |
| --- | --- |
| `due`, `due_text` | The date it falls due, and how the policy puts it |
| `result` | `done`, `partly` (partly done, or in another form), `norecord` (no public update found) or `notdue` |
| `found`, `evidence` | What public sources show, with their links |
| `page`, `quote` | Where the policy says it, and the original words |

`context.json` has population, internet use, data protection laws and the African Union's data convention. `texts.json` lists the documents, with the fingerprint of the file that was read. If you change a `policy_text_url`, check that the page numbers still match the new file.

## Before you put it online

- `SITE_URL` in `shared/src/config.ts` is the address used in citations and shared links.
- `CORRECTIONS_URL` in `shared/src/config.ts` is the page where people report mistakes.

## Known limits

- Many statuses rest on news reports, not on government pages.
- "None found" means nothing was found, not that nothing exists. "No public update found" does not mean the work was not done. The commitments help readers follow the plans, and do not score governments.
- The topic summaries and commitments were drafted with AI from the full documents. A script checks every quote, but no outside expert has reviewed the summaries.
- The policy texts were taken from the files by script, so tables and pictures may be incomplete.
- Some government sites refuse automatic visits, so the link check lists them as "could not be checked".

## Sources

Population and internet use: [World Bank](https://data.worldbank.org/indicator/IT.NET.USER.ZS). Data protection laws: [Africa Data Protection](https://www.africadataprotection.org/en/laws.html). Data convention: [African Union](https://au.int/sites/default/files/treaties/29560-sl-AFRICAN_UNION_CONVENTION_ON_CYBER_SECURITY_AND_PERSONAL_DATA_PROTECTION_0.pdf). Map shapes: [Natural Earth](https://www.naturalearthdata.com/), public domain. The policy texts belong to the governments that wrote them.
