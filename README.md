# Higher Ed AI Literacy Atlas

An interactive map and database of AI literacy requirements, courses, certificates, minors, badges and plans at colleges and universities worldwide.

Live site: https://josebowen.github.io/AILiteracy/

## What you can do

- Map every entry and zoom to a region.
- Guess three shares, lock in, then see the count.
- See when requirements started, inside and outside the United States.
- Compare who is covered, how programs are delivered and which topics they mention.
- Enter what your campus could do and get the closest matching programs.
- Search, filter, compare up to four programs side by side, and download the list.
- Compare 17 AI literacy frameworks by the areas they name.

## Data

`data/programs.csv`, `data/programs.json` and `data/frameworks.json`. Rows are entries, not institutions. Every row links to its source and says whether that source is official, news or third party.

The survey began in June 2026 and was updated in August and December 2026. It is not a census. The United States was searched in more depth than other countries, so counts by country are not rates.

Delivery, time and start year were coded by hand. Topics were coded by keyword from short curriculum descriptions and undercount. Map positions are approximate.

## Build

    npm install
    npm run data     # raw sheet export + build/coding.txt -> data/
    npm run build    # -> index.html
    npm test         # needs Playwright

`npm run data` needs the raw sheet export in `build/main.raw.json` and `build/minors.raw.json`, which are not published.

Country outlines: Natural Earth via world-atlas. No tracking, no cookies.

Compiled by José Antonio Bowen, with Claude. Related work: https://weteachwithai.com/vibe-coding/
