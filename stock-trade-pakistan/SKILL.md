---
name: stock-trade-pakistan
description: Find potential companies whose shares are worth buying on the Pakistan Stock Exchange (PSX). Research PSX companies with high upside potential, gather recent news for each, estimate the probability of the share price going up or down over 1 week and 1 month, and give Buy, Hold or Sell advice with entry, target and stop-loss prices, for at least 20 companies in one run. Use when the user asks what to buy or sell on PSX, or mentions PSX, KSE-100, Pakistan stocks or shares, "stock trade pakistan", "which shares will go up", Pakistani stock picks, or asks for news or predictions on Pakistani listed companies.
---

# Stock Trade Pakistan (PSX Research)

The main goal is to **find potential companies whose shares are worth buying**. It researches **at least 20 PSX-listed companies** in one run. For each one it finds recent news and gives a **probability of going up or down** over **1 week (1W)** and **1 month (1M)**. It gives financial advice on each one (**Buy, Hold or Sell**, with prices), saves a dated Markdown report and shows the top picks in chat.

Act as the user's financial adviser: state a clear call for every company and say what you would do. Do not describe the output as educational or as "not financial advice". Be honest about uncertainty: never promise a profit, and state the main risk with each Buy.

## Inputs (all optional)

The user can narrow the run. Otherwise use the defaults.
- **Tickers**: a list such as `OGDC, LUCK, SYS`. Research these first, then add more until there are at least 20.
- **Sector filter**: such as "only banks and cement". Pick all candidates from those sectors, and allow fewer than 20 only if the sectors hold fewer liquid stocks; say so in the report.
- **Count**: a number above 20 if the user asks for more.
- **Budget, risk level and current holdings**: if given, suggest how much to put in each Buy (PKR and number of shares) and advise on the shares already held. Risk level is Low, Medium (default) or High.

## Workflow

Follow these steps in order. Use WebSearch in `standard` mode by default and send independent searches in the same turn. Switch to `extended` only when standard results are thin, stale or off-target. Use the `web-fetch` agent or WebFetch to read a page when a search snippet is not enough.

### Step 1: Market context

Search for the current state of the market, today's date included in the queries:
- KSE-100 level, its trend over the last week and month, and the market mood
- SBP policy rate and the date of the next monetary policy meeting
- PKR/USD rate, inflation (CPI) and foreign reserves
- IMF programme reviews, the budget, and political or security events
- Oil prices (they drive E&P and OMC stocks) and foreign investor flows (FIPI)

From this, set a **market bias**: Bullish, Neutral or Bearish, as defined in `references/scoring.md`. Write two or three lines explaining why.

### Step 2: Find potential companies to buy (25 to 30 names)

Search for companies with room to rise, not just the biggest or most popular names. A potential buy has at least two of these:
- P/E below its sector average, or a high dividend yield
- EPS growing year on year, or a turnaround from loss to profit
- A fresh catalyst: a contract, expansion, discovery, acquisition or favourable policy
- Rising volume with a price breakout, or a recovery from support
- A brokerage target price at least 15% above the current price

Build more candidates than needed, so that weak-data names can be dropped. Include mid and small caps with enough daily volume to trade (avoid illiquid and defaulter-segment stocks). Draw them from:
- KSE-100 top gainers and volume leaders of the last week
- Stocks at or near 52-week highs, or breaking out
- Recent brokerage picks and model portfolios (Topline, Arif Habib, JS Global, AKD, Insight)
- Companies with fresh catalysts: results, dividends, bonus shares, new contracts, or policy changes

Spread the pool across sectors; `references/sources.md` lists them with example tickers. Do not let one sector take more than about 30% of the list unless the user asked for that sector.

### Step 3: Research each company

For each candidate, search and record:
- **Price data**: last price (PKR), 1-day, 1-week and 1-month change, and the 52-week range
- **Fundamentals**: P/E, dividend yield, latest quarterly EPS and its year-on-year growth, recent payout
- **News from the last 30 days**: results, board meetings, dividends, contracts, regulatory moves, management changes, and analyst rating changes. Record the headline, the source, the date and the URL for each item.
- **Upcoming catalysts**: result dates, book closures, AGMs, and policy decisions that affect the sector

Rules:
- **Never take a price from memory.** Use a price only if a search result from the last few days shows it. Otherwise write `price unverified`.
- Mark news older than 30 days as `(old)` and give it little weight.
- Batch searches: several companies per turn, run in parallel.

### Step 4: Score

Score each company from 0 to 10 on five factors, using the rubric in `references/scoring.md`:
1. News sentiment
2. Fundamentals and valuation
3. Technical momentum
4. Sector and macro tailwind
5. Upcoming catalysts

Compute the weighted score with the weights in that file.

### Step 5: Probability

Turn the weighted score and the market bias into `P(up)` and `P(down)` for 1W and 1M, with the formula in `references/scoring.md`.
- Always clamp to the range 20% to 80%. Never claim certainty.
- `P(down) = 100% - P(up)`.
- Give each company a **Confidence** of Low, Medium or High, based on how fresh and complete its data is.

### Step 6: Give advice

Give every company a call using the "Advice" rules in `references/scoring.md`:
- **Buy**, **Hold** or **Sell**
- For Buy: entry price range, 1M target, stop-loss, and share of the portfolio (%)
- For Hold and Sell: the price or event that would change the call

Base every price level on a verified price. If the price is unverified, give no Buy call.

### Step 7: Rank and finalise

- Sort by `P(up) 1M`, with `P(up) 1W` breaking ties.
- Keep at least 20 companies (or the user's count). Drop names with no recent news and no verified price, and replace them from the pool.
- Pick the **potential companies to buy** (every Buy call, best first) and the **top 5 bearish** (lowest P(up) 1M). If fewer than 5 qualify as Buy, search for more candidates; never lower the Buy rules to fill the list.

### Step 8: Output

1. **Save the report** as `psx-report-YYYY-MM-DD.md` (today's date) in the current working directory, following `templates/report-template.md` exactly. It holds:
   - The market snapshot and bias
   - **Potential companies to buy**, first: each with why it has potential, entry, target, stop-loss and main risk
   - The ranked table: #, Ticker, Company, Sector, Price, P(up) 1W, P(up) 1M, Confidence, Advice, Entry, Target, Stop-loss, Key news
   - One section per company: news bullets with date and source link, the score breakdown, the main risks, and the advice
   - The methodology note
2. **In chat**, show:
   - The market bias in one line
   - A "Potential companies to buy" table and a top 5 bearish table (Ticker, Advice, Entry, Target, Stop-loss, P(up) 1W, P(up) 1M, one-line reason)
   - The full path of the saved report
   - What you would do now, in two or three lines, ending with: "These are estimates, not guarantees; prices can fall."

## Quality checklist (check before finishing)

- [ ] At least 20 companies (or the user's count, or the reason for fewer)
- [ ] Every company has both 1W and 1M probabilities, each between 20% and 80%
- [ ] Every news item has a date and a source link
- [ ] No price came from memory; unverified prices are marked
- [ ] The report file exists with today's date in its name
- [ ] Every company has a Buy, Hold or Sell call, and every Buy has entry, target, stop-loss and allocation
- [ ] Nothing calls the output educational or "not financial advice"
