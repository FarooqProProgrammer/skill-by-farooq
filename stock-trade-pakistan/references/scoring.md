# Scoring rubric and probability formula

## Factor scores (0 to 10 each)

| Factor | Weight (1W) | Weight (1M) | 0–3 (negative) | 4–6 (neutral) | 7–10 (positive) |
|---|---|---|---|---|---|
| **News sentiment** | 0.35 | 0.25 | Losses, downgrades, regulatory action, default, fraud, plant shutdown | No major news or mixed news | Strong results, dividend or bonus, big contract, upgrade, policy win |
| **Fundamentals / valuation** | 0.10 | 0.25 | P/E far above sector, falling EPS, high debt, dividend cut | In line with sector | Cheap P/E against sector, EPS growth above 20% YoY, healthy dividend yield |
| **Technical momentum** | 0.30 | 0.15 | Below 50-day average, falling volume, lower lows, down over 10% in a month | Sideways | Above 50-day average, rising volume, breakout or new 52-week high |
| **Sector / macro tailwind** | 0.10 | 0.20 | Sector hurt by rates, PKR, oil or policy | Neutral | Sector helped (for example rate cuts for cement, autos and steel; oil rise for E&P; high rates for banks) |
| **Upcoming catalysts** | 0.15 | 0.15 | Expected weak results, lock-up expiry, adverse hearing | None known | Results expected strong, book closure for a dividend, index inclusion, policy decision due |

`weighted_score = Σ (factor_score × weight)` → a value from 0 to 10. Use the 1W weights for the 1W score and the 1M weights for the 1M score.

## Market bias adjustment

| Bias | When | Adjustment |
|---|---|---|
| Bullish | KSE-100 up over the last month, rates falling or stable, IMF on track, foreign buying | +5 points |
| Neutral | Mixed signals | 0 |
| Bearish | KSE-100 down, rate hikes, PKR sliding, political or IMF stress, foreign selling | −5 points |

## Probability formula

```
P(up) = 50 + (weighted_score − 5) × 6 + bias_adjustment
P(up) = clamp(P(up), 20, 80)
P(down) = 100 − P(up)
```

Round to whole percentages. Examples:
- Score 8.0, Bullish → 50 + 18 + 5 = 73% up
- Score 5.0, Neutral → 50% up
- Score 2.5, Bearish → 50 − 15 − 5 = 30% up

For the 1W figure, pull the result 30% of the way back toward 50 (short-term moves are noisier):
`P(up)_1W = 50 + (P(up)_1W_raw − 50) × 0.7`, then clamp.

## Confidence

| Level | Rule |
|---|---|
| High | Verified price from the last 3 days, at least 3 news items from the last 30 days, fundamentals found |
| Medium | Verified price, 1–2 recent news items, partial fundamentals |
| Low | Price unverified, or no news from the last 30 days, or factors largely guessed |

A Low-confidence company may stay in the list, but it must never appear in the potential companies to buy.

## Advice

| Call | Rule |
|---|---|
| **Buy** | P(up) 1M is 60% or more, Confidence is Medium or High, and the price is verified |
| **Sell** | P(up) 1M is 40% or less |
| **Hold** | Everything else |

For each Buy:
- **Entry range:** from about 2% below the last price (or nearby support) up to the last price
- **Target (1M):** nearest resistance or the 52-week high; if there is none, 8–15% above entry
- **Stop-loss:** just below nearby support, normally 5–8% under entry
- Only keep the Buy if the possible gain is at least 1.5 times the possible loss; otherwise make it a Hold

**Allocation per stock** (share of the money being invested):

| Risk level | Max per stock | Max per sector | Keep in cash |
|---|---|---|---|
| Low | 7% | 20% | 30% |
| Medium | 10% | 30% | 15% |
| High | 15% | 40% | 5% |

When the market bias is Bearish, add 15 points to the cash share.
