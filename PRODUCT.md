# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
People in Mozambique managing personal money in Meticais. Two groups carry equal weight (confirmed): people with a monthly salary who want to know where it goes, and people with irregular or multiple incomes who need one payment to last several months. Most are likely on phones (FEATURES.md).

## Product Purpose
FinTrack records incomes and expenses, splits income into Necessidades, Desejos and Poupança (50/30/20 by default, percentages editable), and shows whether the month is on track.

## Positioning
A budget built around the Metical and local payment methods (M-Pesa, e-Mola, mKesh, bank, cash), which can also spread a single income over several months.

## Capabilities and Constraints
- Dashboard with month verdict, spending insights and category breakdown; incomes; expenses with recurring rules, category limits, payment method and notes; goals; savings wallet; debts (amount owed, monthly payment, payoff date, payments of any size taken from a chosen income and counted as expenses; no interest calculation); money lent to other people and what they paid back; a running wallet that carries unused money into the next month; a reminder to confirm regular income that was never registered; recurring expenses with a last month and price changes that keep past months; yearly view; Excel export (year or all records); income planner.
- Interface and routes are in Portuguese, Mozambican/European norm (registar, eliminar, ficheiro, renda de casa). Income is "rendimento", never "renda", which means house rent. Routes keep `/rendas`. Currency label is MT.
- The split set on the landing page is kept in the browser tab and saved to the account at sign-up.
- Plans come from the database (`subscription_plans`); registration accepts `?plan=<code>`.
- Not built, never claim: bank or mobile-money sync, bill reminders, goal milestone alerts, PDF export, native apps.

## Brand Commitments
Name FinTrack. The landing page keeps the app's look: brand green, DM Sans, white surfaces (confirmed).

## Evidence on Hand
The product itself. No testimonials, customer counts, press or benchmarks exist; do not fabricate them. Example figures must be labelled as examples.

## Product Principles
- Claim only what the code does.
- Show the product working rather than describing it.
- Landing page, login and app read as one product.
- The divided income is the recurring idea: month, year, expenses, settings and empty screens all use the same three fields.
