# The Model That Knew Tomorrow

**[Open the interactive lab](https://rufinomartin.github.io/the-model-that-knew-tomorrow/)** · **Rufino Martin · Data & AI Labs · 02**

[Break it](https://rufinomartin.github.io/the-model-that-knew-tomorrow/#clock) · [Backtest](https://rufinomartin.github.io/the-model-that-knew-tomorrow/#test) · [Forecast Lab](https://rufinomartin.github.io/the-model-that-knew-tomorrow/#forecast) · [Rating History](https://rufinomartin.github.io/the-model-that-knew-tomorrow/#ratings) · [Data & sources](https://rufinomartin.github.io/the-model-that-knew-tomorrow/#sources)

On 1 May 2012, would you have flagged Spain for review? Eurostat’s April release put the previous year’s deficit at **8.5% of GDP**. A desk with a 9% trigger would have left the file alone. In October the figure changed to **9.4%**. Overwrite April’s number, rerun the May decision and the desk appears to have seen trouble coming.

This interactive study lets you make that mistake on purpose. Then you can trace it from the original publication to a single forecast and measure what it does to a backtest.

## Try it

1. **Break it.** Start with Spain on 1 May 2012. Choose **Leak the revision**, then **Delay by 14 days**. The result changes from *Routine* to *Review* to *No evidence*. The fiscal year never changes.
2. **Backtest.** Give the training data, the test data or both access to later information. Compare the error with simply carrying last year’s balance forward.
3. **Forecast Lab.** For Greece in 2024, move the ECB rate on the ridge curve. Then exclude the rate entirely. Changing an input leaves the fitted coefficients alone; removing an input retrains the model. Compare ridge with least squares, nearest neighbours, a decision tree and the carry-forward baseline.
4. **Rating History.** Compare Switzerland with the United States around 16 May 2025. Or inspect Russia in March 2022: a withdrawal ends the line, rather than pushing it down another notch.

Use **Reset lab** to return to the opening case. For offline use, download [`index.html`](./index.html) using GitHub’s **Download raw file** button and open it in a modern browser. The page includes the JavaScript, data, charts, fonts and source notes. No account, server or API key is required.

## Reproduce the results

Run `python -B build.py --check` from the repository root with Python and Node.js installed. This rebuilds the reader in memory and compares it with `index.html`. See [Methods, data and tests](REPRODUCTION.md) for the release register, numerical checks and optional source audits.

## What the evidence supports

- **12-country release archive.** The lab uses 36 Eurostat deficit and debt releases for fiscal years 2008–2025 and European Central Bank deposit rates. The release dates are real. Receipt delays, review thresholds and investment mandates are simulated. An archive is not proof of when a particular analyst received a file.
- **21-country comparison.** Source: International Monetary Fund, [World Economic Outlook, April 2026](https://www.imf.org/en/publications/weo/issues/2026/04/14/world-economic-outlook-april-2026). The international panel uses a single revised edition, including estimates. It supports retrospective comparison, not a reconstruction of information available at each date. Growth, debt changes and model outputs are the author’s calculations. IMF data are available free of charge under the [IMF’s usage terms](https://www.imf.org/en/about/copyright-and-terms).
- **Rating evidence.** The timeline reconstructs selected long-term foreign-currency grade changes from [Countryeconomy](https://countryeconomy.com/ratings), with dated references in the reader. A flat line does not prove a review took place. The fiscal models predict budget balances, not Moody’s decisions. The separate rating simulator illustrates assumptions, not estimated agency probabilities.

Open **Data & sources** in the lab for country records, release links, calculation code and embedded font licences. Eurostat data © European Union, 2009–2026. ECB interest rates: European Central Bank, Frankfurt am Main, Germany. Source data selected and reformatted by the author. Land geometry: Natural Earth, public domain. Third-party material remains subject to its own terms.

An independent educational project by Rufino Martin. Not affiliated with or endorsed by Moody’s, Eurostat, the ECB, the IMF or Countryeconomy. Not investment advice.
