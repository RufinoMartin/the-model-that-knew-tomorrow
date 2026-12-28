# 02 · The Model That Knew Tomorrow

**Rufino Martin · Data & AI Labs · Data Architecture**
[Open the offline lab](index.html) · [Break the timeline](index.html#clock) · [Run the backtest](index.html#test) · [Forecast Lab](index.html#forecast) · [Rating History](index.html#ratings) · [Inspect the data](index.html#sources)

**Which version of a fact belonged in a decision?** On 23 April 2012 Eurostat put Spain’s 2011 deficit at 8.5% of GDP.[43] A June report described Moody’s downgrade from A3 to Baa3.[32] The 22 October release put the same deficit at 9.4%.[44] If a desk had opened reviews at 9%, an October overwrite would make its May warning system look prescient.

Open `index.html` directly. The data, typefaces, globe and model run inside one file. There is no server, API key, analytics or install. Only following a reference takes you online. Your choices and settings travel in the URL fragment. **Contents → Reset the lab** clears them.

## Try five experiments

1. **The case.** Make a call before seeing a report, or skip. On the verdict, compare the grade in a delayed feed with the grade in the report. Move the order day to the day the feed arrives, then lower the minimum grade. A stale record can matter even when the decision happens to match.
2. **Break it.** Start with Spain, FY 2011, 1 May 2012. Compare *As received* (Routine), *Leak the revision* (Review) and *Delay by 14 days* (No evidence). Move the date past autumn. The once-leaked number becomes legitimate. Follow either row to the interactive data model.
3. **Backtest.** Compare the forecast with simply carrying forward last year’s balance. Remove the ECB rate, then put it back. Backfill a revision in training only. Finally leak the answer in both partitions. Inspect a country-year to see the exact release, weights and error.

4. **Forecast Lab.** Compare five methods on Greece in 2024. Change the ECB input, then exclude the rate entirely. In Rating simulator, test the impact of falling debt versus the debt level.

5. **Rating History.** Compare two sovereigns, select a grade change, then open the same country in the fiscal forecast panel.

The technical guide contrasts overwrite, Type 2 dimensions, SQL Server temporal history, bitemporal records and an as-of join.[71][70][73] The diagram is a logical teaching view over the selected row; it does not implement a database, an entitlement system or a Power BI filter policy.

## What is real?

**Ratings are case evidence, not model labels.** These are five deliberately selected public reports. The date is the publisher’s report date (RTVE or Athens24 / Reuters), not a claim about the exact instant of a Moody’s decision, an effective date or a wire-service delivery. The lab uses the reported pair of grades, not a proprietary history or rating methodology.

| Country | Desk date (simulated) | Report | Change | Question |
|---|---|---|---|---|
| Spain | 2012-05-01 | 2012-06-14 | A3 → Baa3[32] | Can a later revision create a warning that never existed? |
| France | 2012-05-01 | 2012-11-19 | Aaa → Aa1[33] | Does either edition cross the chosen line? |
| Spain | 2018-04-12 | 2018-04-13 | Baa2 → Baa1[34] | What if even the first release comes too late? |
| Spain | 2025-05-01 | 2025-09-26 | Baa1 → A3[18] | Can two editions show the same balance but different debt? |
| Greece | 2024-05-01 | 2024-09-16 | Ba1 → Ba1[107] | Can a better outlook change a grade-only mandate? |

The rating-feed delay, receipt dates, review threshold, order and fund policy are invented. The purchase check treats the report as day zero and assumes no other grade change; a receipt on the order day counts. The review rule uses `−balance ≥ threshold`. No eligible record means no automated decision, not a zero deficit. These cases cannot establish rating accuracy: there is no systematic sample of possible decisions, including unchanged ratings. No investment advice or institutional endorsement.

**Eurostat fiscal data.** The original panel takes the most recent fiscal year shown in each of 36 dated Eurostat excessive deficit procedure releases, rather than querying current history.[1] Fiscal years 2008–2025 give two releases each through 21 October 2026.[37][65] Each of the 432 records is keyed by `iso × fy × edition`. The fixed countries are Austria, Belgium, Germany, Greece (`EL`), Spain, Finland, France, Ireland, Italy, Luxembourg, the Netherlands and Portugal. This is a selected panel, not all of Europe. Both gross debt and the signed balance (negative for deficit) are percentages of GDP, at the national table’s published precision.

**Interest rates.** Resolve the ECB deposit facility rate by the last effective date on or before each decision. The 38 entries include the December 2008 rate in effect at the first selectable date and run to 23 December 2026.[35] This common policy rate is neither a country-specific borrowing cost nor a log of when someone received an announcement. The archive is frozen on 26 December 2026.

**Limits of the evidence.** Spring and autumn mean the first and second notifications for the previous year. Neither is guaranteed final. The documents available now may themselves have been corrected. No independent original capture, desk-access log or intraday timestamp is asserted. The change in accounting framework in 2014 affects comparability.[47][48] Some issues carry reservations, for example Greece in spring 2010.[39] Caution flags are reading aids; inspect each bulletin for amendments, national notes and scope. Reject the inference that a revision caused a downgrade.

## Reproduce the experiment

For each **1 May in year Y**, forecast the signed balance of Y in the next spring’s first notification. The valid fiscal input describes Y−1. Restrict eligible versions to `published ≤ decision AND received ≤ decision` **before** choosing the most recently published row. The backtest assumes zero lag and is separate from the adjustable desk scenarios. There is no label for a 2026 forecast in this archive.

One pooled ridge regression minimises the sum of squared residuals plus the sum of squared slopes, with penalty 1 and an unpenalised intercept.[74] The inputs are balance in percentage units, debt divided by 100 and optionally the ECB rate in percentage units. Scaling is fixed. Fit once at the selected split; no tuning, weighting, clipping or annual refit. Every training label must be available by the first test decision. The figure to minimise is mean absolute error in percentage points of GDP, equally weighted by country-year.

**Default split:** 108 training rows (2009–2017), 96 test rows (2018–2025). Same labels and benchmark in every comparison below. Values are local computations from [the panel](data/panel.json) and [the engine](src/engine.js), rounded after scoring.

| Forecast | Train / test inputs | MAE (pp) | May timing check |
|---|---|---:|---|
| Repeat last balance | Prior spring only | 2.033 | Pass |
| Fiscal + ECB | Spring / spring | 4.740 | Pass |
| Fiscal only | Spring / spring | 1.986 | Pass |
| Fiscal + ECB | Autumn / spring | 4.478 | Fail: backfilled training |
| Fiscal + ECB | Autumn / autumn | 4.471 | Fail: late editions in both sets |
| Fiscal + ECB | Next spring / next spring | 0.006 | Fail: target included in both sets |

The ECB feature hurts on this split. Removing it narrowly beats the simple benchmark. This is an exploratory comparison on shared years, not proof that the effect generalises or that policy rates cause deficits. A flag for late training data refers to each historical example’s decision date, even if the revision was known at training time. The near-perfect last row measures a broken join, not forecasting skill.

## Forecast Lab: what changes the answer?

[Open the five-method comparison](index.html#forecast) · [Inspect the ECB curve](index.html#forecast?axis=3) · [Open the Greek rating exercise](index.html#forecast?case=4&labtab=1)

**Two different targets.** The methods below predict a continuous fiscal balance from dated inputs. The rating exercise asks how assumptions move probability between three ordered outcomes. The latter is not trained on five handpicked reports, and a fiscal forecast never becomes a Moody’s prediction.

**Expanded inputs.** [Release context](data/context.json) joins 1:1 on `iso:fy:edition` with matching source ID. From each national table use the final two annual GDP amounts (current prices, €m), prior debt ratio and latest revenue ratio. Derive `100 × (GDP / prior GDP − 1)` and `debt ratio − prior debt ratio` within the **same release**, not by importing the previous year from a newer bulletin. The parser rejects ambiguous PDF number grouping. This is nominal growth, not real output growth. The spring-only May experiment uses the same country-years and targets as the original backtest, with the new inputs enabled by default. The old backtest intentionally retains its fixed specification for comparability.

### Fiscal forecasts

With the expanded inputs and ECB rate, split at 2018, on-time data only. Forecasts below are for Greece in May 2024. The input balance was −1.6% of GDP.[24] The following spring’s first estimate for 2024 was **+1.3%**.[6] Errors are in percentage points. Values computed by the [local implementations](src/science.js) on 96 held-out country-years:

| Method | Greece forecast | MAE | RMSE | Mean error |
|---|---:|---:|---:|---:|
| Carry forward | −1.60% | 2.033 | 3.070 | +0.173 |
| Least squares | −11.94% | 4.841 | 6.284 | −2.020 |
| Ridge (λ = 1) | −10.23% | 4.366 | 5.635 | −1.656 |
| Neighbours (k = 7) | −3.09% | 2.344 | 3.239 | +0.307 |
| Decision tree (depth 3) | +0.04% | 2.664 | 3.924 | −0.124 |

- **Least squares and ridge:** minimise squared errors, plus λ times the sum of squared slopes for ridge. Intercept unpenalised. λ = 0 gives least squares. Fixed units as above, with growth and revenue in percentage units and debt change in points.[82][74]
- **Nearest neighbours:** Euclidean distance after dividing differences by population standard deviations estimated only on training data. Equal votes, ties by year then country code.[80]
- **Regression tree:** search adjacent-value midpoints to reduce within-child squared error. Minimum four rows on either side, mean outcome in each leaf. Ties resolve by input order then threshold.[81]
- **Reading the charts:** The plot varies one input, holding the others fixed, with training observations projected onto that plane. Shading spans the observed training range for that input, not a confidence interval or joint support. Step curves are sampled; the marker and evaluation use exact model calls. Moving an input changes the hypothetical prediction, not the historical errors. Changing a hyperparameter refits the method. Bias is forecast minus observed, averaged across rows. RMSE emphasises larger misses.

**Try the rate switch.** At the Greek cutoff the ECB deposit rate was 4%, outside the −0.4% to +0.5% training range.[35] Removing it and refitting changes the expanded ridge prediction to +1.22% and its MAE to 2.736 pp. That beats the original ridge on this file, not carry-forward across the panel. Removing the rate refits all coefficients; setting the rate slider to zero does not. The additional features also need to justify themselves: the smaller no-rate specification scored 1.986 pp on this split. No causal inference or untouched validation after exploratory tuning.

### Rating simulator

The case and Forecast Lab share one scenario. Six dated inputs (deficit, debt, debt change, nominal growth, revenue share, ECB rate) and two fictional adjustments (banking stress and institutional capacity) enter an **illustrative ordered logistic model**.[79] A larger score favours upgrade. All centres and slopes are exposed in the table; **all coefficients and thresholds are teaching assumptions**, not estimates, probabilities supplied by Moody’s or claims about its internal methodology. The case file uses the last eligible edition; before the first FY 2017 issue the simulator explicitly falls back to FY 2016 autumn.[54] The actual FY 2017 decision ticket still reports no evidence for that year.

`z = Σ (value − centre) × slope`. With `σ(t) = 1 / (1 + exp(−t))` and `w = 1.5` by default, `Down = σ(−w − z)`, `Up = σ(z − w)` and `Hold = 1 − Down − Up`. Each +1 comparison changes only that row, expressed in percentage points of probability. Linked quantities can move together in the real world. The starting grade, outlook and number of notches are not modelled. No estimates of real rating odds or accuracy follow from this exercise.

The Greek case is an affirmation, not a missing report. Debt fell from 172.7% to 161.9% of GDP in the spring bulletin.[24] The September report described a positive outlook with Ba1 unchanged.[107] Baa3 is the adjacent investment-grade boundary. Research on sovereign **levels** also considers external debt, reserves, institutional effectiveness and default history.[97] To estimate **moves**, define the horizon, reconstruct available starting grades and every eligible review including unchanged ones, then reserve later years for calibration and testing. ESMA’s European Rating Platform starts in July 2015 and cannot supply the earlier cases on its own.[83] Check rights before use. No ESMA data are included.

## Rating History and the international panel

[Compare Greece with Spain](index.html#ratings) · [Switzerland vs USA](index.html#ratings?probe=CH&peer=US) · [Argentina in Forecast Lab](index.html#forecast?probe=AR&global=1&axis=5)

**Grade timeline.** Pick any two countries or choose no comparison. Click the plot, scrub the date or jump between events. Each step uses the first two columns of the Moody’s long-term foreign-currency section of the country table below. Each starting grade comes from the last usable observation before 2008. Carry a reported grade until the next grade change or the end of the window, 26 December 2026. Exclude outlook-only changes, repeated grades, short-term symbols (including NP in Portugal’s 2013 entry) and local-currency data. A flat line means no different grade was found; it does not establish that reviews occurred. Action dates can differ from publication dates in the five dossiers. Equal vertical steps are not equal changes in risk. Baa3 is the boundary.[97]

The [frozen snapshot](data/world.json) holds 21 starting grades, 88 grade changes and one withdrawal. Russia’s series ends at withdrawal on 31 March 2022, represented by null rather than a new grade.[156][204] A single day separates Aaa from Aa1 in the US example: try 15 and 16 May 2025.[192] These are secondary records, not an agency-certified complete history, and no grade is a fiscal-model feature or target.

| Economy | Code | Grade evidence | Moves after opening grade (excludes withdrawal) |
|---|---|---|---:|
| Argentina | AR / ARG | Countryeconomy[174] | 8 |
| Australia | AU / AUS | Countryeconomy[175] | 0 |
| Austria | AT / AUT | Countryeconomy[176] | 1 |
| Belgium | BE / BEL | Countryeconomy[177] | 2 |
| Brazil | BR / BRA | Countryeconomy[178] | 5 |
| Chile | CL / CHL | Countryeconomy[179] | 4 |
| Finland | FI / FIN | Countryeconomy[180] | 1 |
| France | FR / FRA | Countryeconomy[181] | 3 |
| Germany | DE / DEU | Countryeconomy[182] | 0 |
| Greece | EL / GRC | Countryeconomy[155] | 17 |
| Ireland | IE / IRL | Countryeconomy[183] | 12 |
| Italy | IT / ITA | Countryeconomy[184] | 5 |
| Japan | JP / JPN | Countryeconomy[185] | 3 |
| Luxembourg | LU / LUX | Countryeconomy[186] | 0 |
| Netherlands | NL / NLD | Countryeconomy[187] | 0 |
| New Zealand | NZ / NZL | Countryeconomy[188] | 0 |
| Portugal | PT / PRT | Countryeconomy[189] | 11 |
| Russia | RU / RUS | Countryeconomy[156] | 7 |
| Spain | ES / ESP | Countryeconomy[190] | 8 |
| Switzerland | CH / CHE | Countryeconomy[191] | 0 |
| United States | US / USA | Countryeconomy[192] | 1 |

**Fiscal data: two different experiments.** Source: International Monetary Fund, World Economic Outlook, April 2026 vintage.[170][173] This fixed SDMX extract contains four annual series for 21 countries from 2007 to 2025: general government net lending/borrowing, gross debt, nominal GDP in national currency and general government revenue (`GGXCNL_NGDP`, `GGXWDG_NGDP`, `NGDP`, `GGR_NGDP`). All except nominal GDP are ratios to GDP. The 2007 values seed 2008 differences. The 1,596 input values include revisions and may include staff estimates. Ratios do not eliminate differences in fiscal calendars, institutional coverage or inflation. The nominal growth slider accommodates the observed high inflation years; no inflation correction is implied.

The worldwide comparison is **retrospective**. For target year Y, use Y−1 balance and debt, optionally adding debt change, nominal growth and revenue. Never use an ECB policy rate for this panel. With the 2018 split the same five estimators train on 189 and score on 168 country-years. Mean absolute errors (pp) in the expanded default: persistence 2.109, least squares 2.093, ridge 2.093, neighbours 2.085 and tree 2.069. These are local calculations, not official IMF forecasts. Splitting by year cannot undo later revisions. Switching to Eurostat changes the country set, source, vintage and target definition; do not attribute a difference between the panels to a model alone. Original real-time release tests remain separate.

**Reproduction and permissions.** `python -B world.py --check` validates the offline identifiers. `python -B world.py --refresh-check` rebuilds the covered series in memory from the 21 country tables and IMF endpoint and compares them to the frozen copy without overwriting it. Russia’s separately documented withdrawal is fixed in the parser; the live comparison does not reverify that news report.[204] IMF data are available free of charge under the IMF’s terms; check commercial reuse separately.[157] This educational project does not grant a licence to redistribute third-party materials. Check the applicable source terms before repackaging them.

## Build and checks

The offline build uses only Python and Node standard libraries (tested with Python 3.14.9 and Node 26.15.1). Run in this directory. The first command checks the supplied page without rewriting it; run `python -B build.py` after editing `src/` or `data/`.

```sh
python -B build.py --check
python -B tests/data_test.py
node tests/time.cjs
node tests/rating.cjs
node tests/hold.cjs
python -B tests/context.py
node tests/science.cjs
node tests/world.cjs
python -B world.py --check
python -B tests/forecast_check.py
node tests/model.cjs
python -B tests/parity.py
node tests/reader.cjs
```

- `tests/forecast_check.py` independently checks 3,120 forecasts across six configurations using QR, direct distance calculations and a separate exhaustive split search. It also checks the Greek ordinal calculation. `tests/context.py` checks the 432 context keys and six national-table fixtures. `tests/science.cjs` checks signs, probability mass, release timing and model identities. These are implementation checks, not calibration.
- `tests/parity.py` independently constructs the training rows with SQLite, solves the regression with 40-digit decimal arithmetic and checks 9,072 predictions across all 90 settings within `1e-8`. These are repeated runs on the same panel, not 9,072 independent observations. This tests implementation agreement, not the truth of the input data.
- Optional browser check: `node tests/browser.cjs` expects a separate Chrome for Testing headless shell at `.local/chrome-headless-shell-win64/chrome-headless-shell.exe` (tested with 159.0.8154.112 on Windows). It uses a temporary isolated profile and a private pipe. It exercises every choice and chapter, model settings, small and wide layouts, Back, reload, keyboard, pointer controls, links between records, and the no-script source list. `--pictures` captures layouts instead of running the interaction suite. No browser binaries ship in the reader.
- Optional source audit: `python -B prepare.py --fetch` retrieves missing Eurostat and ECB files under the ignored `.local/raw/` directory. `python -B prepare.py` rechecks cached inputs without network access. Both need `pdftotext` with `-raw` on PATH (tested with Xpdf 4.06). The parser checks PDF hashes, dates, fields and complete country-year-edition keys. HTML navigation can change, so compare extracted values. A mismatch stops rather than replacing the frozen panel. If a publisher moves a file, investigate the dated issue; do not substitute today’s series. The offline build does not depend on continued availability of these URLs.
- [Source manifest](data/sources.json) maps source IDs to URLs and bulletin dates. [Panel](data/panel.json) carries page numbers for PDFs and `null` for web tables. [Rating cases](data/actions.json) are manually coded facts, not downloaded agency data. The source viewer shows the running engine and per-row references. `.local/` is unshipped working material.

## Attribution

Eurostat, © European Union, 2009–2026. Selection, extraction, joining, formatting and calculations by the author. Eurostat is not responsible for this analysis or its conclusions.[5]

Source for interest rates: European Central Bank, Frankfurt am Main, Germany. The source is available free of charge; effective dates and rate values selected and reformatted here.[35][36]

The locator globe uses simplified Natural Earth land geometry (v5.1.2, public domain).[67][68] It does not encode risk. Embedded Unbounded, Manrope and JetBrains Mono fonts have their [notices and SIL Open Font Licences](src/licenses.html) included in the reader.

## Eurostat edition register

| Fiscal year | First release | Second release |
|---:|---|---|
| 2008 | 2009-04-22[37] | 2009-10-22[38] |
| 2009 | 2010-04-22[39] | 2010-11-15[40] |
| 2010 | 2011-04-26[41] | 2011-10-21[42] |
| 2011 | 2012-04-23[43] | 2012-10-22[44] |
| 2012 | 2013-04-22[45] | 2013-10-21[46] |
| 2013 | 2014-04-23[47] | 2014-10-21[48] |
| 2014 | 2015-04-21[49] | 2015-10-21[50] |
| 2015 | 2016-04-21[51] | 2016-10-21[52] |
| 2016 | 2017-04-24[53] | 2017-10-23[54] |
| 2017 | 2018-04-23[55] | 2018-10-22[56] |
| 2018 | 2019-04-23[57] | 2019-10-21[58] |
| 2019 | 2020-04-22[59] | 2020-10-22[60] |
| 2020 | 2021-04-22[20] | 2021-10-21[21] |
| 2021 | 2022-04-22[61] | 2022-10-21[62] |
| 2022 | 2023-04-21[63] | 2023-10-23[64] |
| 2023 | 2024-04-22[24] | 2024-10-22[23] |
| 2024 | 2025-04-22[6] | 2025-10-21[22] |
| 2025 | 2026-04-22[7] | 2026-10-21[65] |

## Sources

[1] https://ec.europa.eu/eurostat/web/government-finance-statistics/excessive-deficit-procedure/edp-notification-tables — Eurostat · Notification tables
[5] https://ec.europa.eu/eurostat/help/copyright-notice — Eurostat · Reuse policy
[6] https://ec.europa.eu/eurostat/web/products-euro-indicators/w/2-22042025-ap — Eurostat · 2025-04-22 · EDP 2024 / first
[7] https://ec.europa.eu/eurostat/web/products-euro-indicators/w/2-22042026-ap — Eurostat · 2026-04-22 · EDP 2025 / first
[18] https://www.rtve.es/noticias/20250926/moodys-fitch-mejoran-nota-espana-fortaleza-economia/16746808.shtml — RTVE · Spain · 26 Sep 2025
[20] https://ec.europa.eu/eurostat/documents/2995521/11563047/2-22042021-AP-EN.pdf — Eurostat · 2021-04-22 · EDP 2020 / first
[21] https://ec.europa.eu/eurostat/documents/2995521/11563331/2-21102021-AP-EN.pdf/257365fa-8a66-cab8-f60c-06ca9c916a7a — Eurostat · 2021-10-21 · EDP 2020 / second
[22] https://ec.europa.eu/eurostat/web/products-euro-indicators/w/2-21102025-ap — Eurostat · 2025-10-21 · EDP 2024 / second
[23] https://ec.europa.eu/eurostat/web/products-euro-indicators/w/2-22102024-ap — Eurostat · 2024-10-22 · EDP 2023 / second
[24] https://ec.europa.eu/eurostat/web/products-euro-indicators/w/2-22042024-ap — Eurostat · 2024-04-22 · EDP 2023 / first
[32] https://www.rtve.es/noticias/20120614/agencia-moodys-rebaja-tres-escalones-calificacion-deuda-espanola/535522.shtml — RTVE / EFE · Spain · 14 Jun 2012
[33] https://www.rtve.es/noticias/20121119/moodys-rebaja-calificacion-deuda-francia-desde-aaa-hasta-aa1/575521.shtml — RTVE / EFE · France · 19 Nov 2012
[34] https://www.rtve.es/noticias/20180413/moodys-sube-escalon-nota-espana/1714100.shtml — RTVE · Spain · 13 Apr 2018
[35] https://www.ecb.europa.eu/stats/policy_and_exchange_rates/key_ecb_interest_rates/html/index.en.html — European Central Bank · Key ECB interest rates
[36] https://www.ecb.europa.eu/services/using-our-site/disclaimer/html/index.en.html — ECB · Copyright and disclaimer
[37] https://ec.europa.eu/eurostat/documents/2995521/5066026/2-22042009-BP-EN.PDF.pdf/3a40e5ce-3f1b-4eed-9700-df3352ba3f56 — Eurostat · 2009-04-22 · EDP 2008 / first
[38] https://ec.europa.eu/eurostat/documents/2995521/5074630/2-22102009-AP-EN.PDF.pdf/490aa296-ccc7-4714-91c5-b5c8ddb73948 — Eurostat · 2009-10-22 · EDP 2008 / second
[39] https://ec.europa.eu/eurostat/documents/2995521/5046142/2-22042010-BP-EN.PDF.pdf/0ff48307-d545-4fd6-8281-a621cbda385d — Eurostat · 2010-04-22 · EDP 2009 / first
[40] https://ec.europa.eu/eurostat/documents/2995521/5051930/2-15112010-AP-EN.PDF.pdf/6704b50f-d771-4c98-889e-261a5f74396d — Eurostat · 2010-11-15 · EDP 2009 / second
[41] https://ec.europa.eu/eurostat/documents/2995521/5036122/2-26042011-AP-EN.PDF.pdf/11e08a70-1b0d-41be-9dc3-17e99c3585e5 — Eurostat · 2011-04-26 · EDP 2010 / first
[42] https://ec.europa.eu/eurostat/documents/2995521/5037534/2-21102011-AP-EN.PDF.pdf/3eb0463f-c019-44de-ac16-fc360b4ef4f9 — Eurostat · 2011-10-21 · EDP 2010 / second
[43] https://ec.europa.eu/eurostat/documents/2995521/5147302/2-23042012-AP-EN.PDF.pdf/30b8f91b-4325-4d6b-9c6f-6e699ff87cd5 — Eurostat · 2012-04-23 · EDP 2011 / first
[44] https://ec.europa.eu/eurostat/documents/2995521/5154238/2-22102012-AP-EN.PDF.pdf/9ed717fc-5cb6-4c45-9a8b-b71cdca8371d — Eurostat · 2012-10-22 · EDP 2011 / second
[45] https://ec.europa.eu/eurostat/documents/2995521/5171846/2-22042013-AP-EN.PDF.pdf/bb7ad61c-6f17-4a86-8f13-4747a2b6c2ed — Eurostat · 2013-04-22 · EDP 2012 / first
[46] https://ec.europa.eu/eurostat/documents/2995521/5163882/2-21102013-AP-EN.PDF.pdf/5225d4bc-136e-4a10-8d9a-7fec59b8dd84 — Eurostat · 2013-10-21 · EDP 2012 / second
[47] https://ec.europa.eu/eurostat/documents/2995521/5178982/2-23042014-AP-EN.PDF.pdf/83e13609-68f7-4cac-9dd7-0ccf92663564 — Eurostat · 2014-04-23 · EDP 2013 / first
[48] https://ec.europa.eu/eurostat/documents/2995521/5182258/2-21102014-AP-EN.PDF.pdf/497e3b55-dca0-482f-93e0-d82f81bc92d7 — Eurostat · 2014-10-21 · EDP 2013 / second
[49] https://ec.europa.eu/eurostat/documents/2995521/6796757/2-21042015-AP-EN.pdf/2a3922ae-2976-4aef-b6ce-af19bde6a236 — Eurostat · 2015-04-21 · EDP 2014 / first
[50] https://ec.europa.eu/eurostat/documents/2995521/7036737/2-21102015-AP-EN.pdf/22806a48-3bb0-4eb0-b641-d420af17be5b — Eurostat · 2015-10-21 · EDP 2014 / second
[51] https://ec.europa.eu/eurostat/documents/2995521/7235991/2-21042016-AP-EN.pdf/50171b56-3358-4df6-bb53-a23175d4e2de — Eurostat · 2016-04-21 · EDP 2015 / first
[52] https://ec.europa.eu/eurostat/documents/2995521/7704449/2-21102016-AP-EN.pdf/f113daf6-9f48-4bb1-832d-e3a71e5ef009 — Eurostat · 2016-10-21 · EDP 2015 / second
[53] https://ec.europa.eu/eurostat/documents/2995521/7997684/2-24042017-AP-EN.pdf/d83f50f3-ecab-457a-a46b-f58d3e42a030 — Eurostat · 2017-04-24 · EDP 2016 / first
[54] https://ec.europa.eu/eurostat/documents/2995521/8338481/2-23102017-AP-EN.pdf/d980082d-a002-4871-9d81-a4152e27e0c4 — Eurostat · 2017-10-23 · EDP 2016 / second
[55] https://ec.europa.eu/eurostat/documents/2995521/8824490/2-23042018-AP-EN.pdf/6e5b346e-e302-4132-920a-854b00ac196d — Eurostat · 2018-04-23 · EDP 2017 / first
[56] https://ec.europa.eu/eurostat/documents/2995521/9328077/2-22102018-AP-EN.pdf/e1b423ef-a337-42ea-90cb-4a6775ba4c07 — Eurostat · 2018-10-22 · EDP 2017 / second
[57] https://ec.europa.eu/eurostat/documents/2995521/9731224/2-23042019-AP-EN.pdf/bb78015c-c547-4b7d-b2f7-4fffe7bcdfad — Eurostat · 2019-04-23 · EDP 2018 / first
[58] https://ec.europa.eu/eurostat/documents/2995521/10064349/2-21102019-AP-EN.pdf/61ae39d7-6764-2a16-ede5-e6da00249c27 — Eurostat · 2019-10-21 · EDP 2018 / second
[59] https://ec.europa.eu/eurostat/documents/2995521/10294648/2-22042020-AP-EN.pdf/6c8f0ef4-6221-1094-fef7-a07764b0369f — Eurostat · 2020-04-22 · EDP 2019 / first
[60] https://ec.europa.eu/eurostat/documents/2995521/10663714/2-22102020-AP-EN.pdf/7a9993de-a07d-4223-d8bb-83d1df836055 — Eurostat · 2020-10-22 · EDP 2019 / second
[61] https://ec.europa.eu/eurostat/documents/2995521/14497748/2-22042022-AP-EN.pdf/332c1346-5604-bad3-adf1-1fde9c4574f2 — Eurostat · 2022-04-22 · EDP 2021 / first
[62] https://ec.europa.eu/eurostat/documents/2995521/15131952/2-21102022-AP-EN.pdf/804b41ae-f509-d4fd-0b87-8b0e097112ee — Eurostat · 2022-10-21 · EDP 2021 / second
[63] https://ec.europa.eu/eurostat/documents/2995521/16349856/2-21042023-AP-EN.pdf/6c5d7d4d-1988-dd8b-ea8e-7af2f5049031 — Eurostat · 2023-04-21 · EDP 2022 / first
[64] https://ec.europa.eu/eurostat/documents/2995521/17724161/2-23102023-AP-EN.pdf/307ffc6e-1bd7-0dbe-337b-7a85645c8e35 — Eurostat · 2023-10-23 · EDP 2022 / second
[65] https://ec.europa.eu/eurostat/web/products-euro-indicators/w/2-21102026-ap — Eurostat · 2026-10-21 · EDP 2025 / second
[67] https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson/ne_110m_land.geojson — Natural Earth · Land, 1:110m · v5.1.2
[68] https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/README.md — Natural Earth · Public domain
[70] https://learn.microsoft.com/en-us/sql/relational-databases/tables/temporal-tables?view=sql-server-ver17 — Microsoft · Temporal tables
[71] https://learn.microsoft.com/en-us/power-bi/guidance/star-schema — Microsoft · Star schemas and Type 2 dimensions
[73] https://martinfowler.com/articles/bitemporal-history.html — Martin Fowler · Bitemporal history
[74] https://scikit-learn.org/stable/modules/generated/sklearn.linear_model.Ridge.html — scikit-learn · Ridge objective
[79] https://stats.oarc.ucla.edu/r/dae/ordinal-logistic-regression — UCLA OARC · Ordinal logistic regression
[80] https://scikit-learn.org/stable/modules/generated/sklearn.neighbors.KNeighborsRegressor.html — scikit-learn · K-nearest neighbours regression
[81] https://scikit-learn.org/stable/modules/generated/sklearn.tree.DecisionTreeRegressor.html — scikit-learn · Regression tree and squared error
[82] https://scikit-learn.org/stable/modules/generated/sklearn.linear_model.LinearRegression.html — scikit-learn · Ordinary least squares
[83] https://www.esma.europa.eu/publications-and-data/databases-and-registers — ESMA · European Rating Platform coverage
[97] https://www.ecb.europa.eu/pub/pdf/scpwps/ecbwp711.pdf — Afonso, Gomes & Rother · What “hides” behind sovereign debt ratings? ECB Working Paper 711
[107] https://www.athens24.com/news/moodys-revises-greeces-outlook-to-positive-maintains-ratings-at-ba1.html — Athens24 / Reuters · Greece affirmed at Ba1, outlook positive · 16 September 2024
[155] https://countryeconomy.com/ratings/greece — Countryeconomy · Greece · Moody’s long-term foreign currency
[156] https://countryeconomy.com/ratings/russia — Countryeconomy · Russia · Moody’s long-term foreign currency
[157] https://www.imf.org/en/about/copyright-and-terms — International Monetary Fund · Copyright and Usage · Statistical Data
[170] https://api.imf.org/external/sdmx/3.0/data/dataflow/IMF.RES/WEO_2026_APR_VINTAGE/~/ARG+AUS+AUT+BEL+BRA+CHL+FIN+FRA+DEU+GRC+IRL+ITA+JPN+LUX+NLD+NZL+PRT+RUS+ESP+CHE+USA.GGXCNL_NGDP+GGXWDG_NGDP+NGDP+GGR_NGDP.A — IMF · World Economic Outlook · April 2026 vintage · 21 economies, four series (SDMX)
[173] https://www.imf.org/en/publications/weo/issues/2026/04/14/world-economic-outlook-april-2026 — IMF · World Economic Outlook · April 2026 · estimates and projections
[174] https://countryeconomy.com/ratings/argentina — Countryeconomy · Argentina · Moody’s long-term foreign currency
[175] https://countryeconomy.com/ratings/australia — Countryeconomy · Australia · Moody’s long-term foreign currency
[176] https://countryeconomy.com/ratings/austria — Countryeconomy · Austria · Moody’s long-term foreign currency
[177] https://countryeconomy.com/ratings/belgium — Countryeconomy · Belgium · Moody’s long-term foreign currency
[178] https://countryeconomy.com/ratings/brazil — Countryeconomy · Brazil · Moody’s long-term foreign currency
[179] https://countryeconomy.com/ratings/chile — Countryeconomy · Chile · Moody’s long-term foreign currency
[180] https://countryeconomy.com/ratings/finland — Countryeconomy · Finland · Moody’s long-term foreign currency
[181] https://countryeconomy.com/ratings/france — Countryeconomy · France · Moody’s long-term foreign currency
[182] https://countryeconomy.com/ratings/germany — Countryeconomy · Germany · Moody’s long-term foreign currency
[183] https://countryeconomy.com/ratings/ireland — Countryeconomy · Ireland · Moody’s long-term foreign currency
[184] https://countryeconomy.com/ratings/italy — Countryeconomy · Italy · Moody’s long-term foreign currency
[185] https://countryeconomy.com/ratings/japan — Countryeconomy · Japan · Moody’s long-term foreign currency
[186] https://countryeconomy.com/ratings/luxembourg — Countryeconomy · Luxembourg · Moody’s long-term foreign currency
[187] https://countryeconomy.com/ratings/netherlands — Countryeconomy · Netherlands · Moody’s long-term foreign currency
[188] https://countryeconomy.com/ratings/new-zealand — Countryeconomy · New Zealand · Moody’s long-term foreign currency
[189] https://countryeconomy.com/ratings/portugal — Countryeconomy · Portugal · Moody’s long-term foreign currency
[190] https://countryeconomy.com/ratings/spain — Countryeconomy · Spain · Moody’s long-term foreign currency
[191] https://countryeconomy.com/ratings/switzerland — Countryeconomy · Switzerland · Moody’s long-term foreign currency
[192] https://countryeconomy.com/ratings/usa — Countryeconomy · United States · Moody’s long-term foreign currency
[204] https://eng.bashinform.ru/news/economy/2022-03-31/moody-s-withdrew-russia-s-ratings-and-several-of-its-subjects-including-bashkiria-2751722 — Bashinform · Moody’s withdrawal of Russian ratings · 31 March 2022
