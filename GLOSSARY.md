# SimplePay SDK

A Node.js SDK for the SimplePay v2 payment gateway: the merchant's server starts payments, queries and refunds transactions, and verifies what SimplePay sends back.

## Language

**Merchant account**:
The merchant id and secret key pair SimplePay issues for one currency. HUF_SZEP (SZÉP card) is a merchant account of its own, even though it charges in HUF.
_Avoid_: config, credentials, currency (when the account is meant)

**Payment start**:
A request that opens a transaction at SimplePay: one-time and recurring (`/start`), token (`/dorecurring`), Google Pay (`/dogooglepay`) and Apple Pay (`/startapplepay`). Every start shares the start fields (order reference, customer email, language, total, timeout, invoice); each variant adds only what SimplePay defines for it.
_Avoid_: checkout, payment init
