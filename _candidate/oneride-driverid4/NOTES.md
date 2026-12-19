# DRIVERID4 candidate (supersedes DRIVERID3 a975442f) - PR doc

Branch: `candidate/oneride-driverid4-20261219`. Base: live main `b505b551` (build 20261219113127-mycar3b: CarFlow10 + MYCAR1/2/3).
Build id of this candidate: `20261219114000-driverid4`. Status: CANDIDATE for Max. Not released. Gate `oneride_receive` stays OFF. Server file stays PROPOSED_NOT_APPLIED.
Why a new hash: DRIVERID3 was built on MYCAR1 (7335b405). Main has since gained MYCAR2 and MYCAR3 (page-owned Step 1 heading, "not open yet" placeholder, solid Get paid button, renamed sidebar/page, Step 3 button, counter fix). DRIVERID4 is the same card and same shell fix, re-applied on top. All DRIVERID3 behaviour is unchanged.

## What changed versus DRIVERID3 (the only differences)
1. Vehicle: MYCAR3's Step 1 heading and "not open yet" placeholder are KEPT. The only Vehicle change is one line: the existing empty slot `ride-driver-id-slot` now holds the card (plus one import line). Diff vs Vehicle-Car10.js is 2 lines. The card draws NO heading of its own (no Step prop), so there is exactly one Step 1 heading.
2. The MYCAR3 CSS already hides the placeholder while the slot is non-empty, so when the card is on (gate ON or `?preview=driverid`) the placeholder disappears and the card sits between Step 1 and Step 2. When the card is off the slot is empty and drivers see the honest placeholder, as on live today.
3. Shell (`index-WguBc3sX.js`): same `VerifyIdentity` start fence as DRIVERID3, two Vehicle refs now point at `Vehicle-Id4.js`, build id changed. Nothing else (MYCAR2/3 rename strings kept).
4. Apply script: `patch/apply_id4.py` (same safe order as id3: read, build in memory, validate, then write; any failure exits non-zero and writes nothing). New anchors for the MYCAR3 slot.
Unchanged vs live main: History, Home, OwCarKit chunks (byte-identical). Hard-block tokens unchanged: 8.99 x4, useAuth x2, stripe x81, no OneScore/Arena/admin/RLS text touched. Server SQL unchanged and unapplied.

## Evidence (my own harnesses, Chromium with mocked Supabase; not Max's)
- DRIVERID3 hostile + card suite on this build: 163/163 on the cases whose contract is unchanged. 4 cases (B3c, B3e in en + es) asserted the pre-MYCAR3 contract ("placeholder gone", "no Step 1 heading when off"). I rewrote them to the MYCAR3 contract (placeholder hidden with the card on, shown once with one Step 1 heading when off) and re-ran the B3 group: 13/13. Total 167/167 (logs: run_candidate_163of167_before_B3_contract_update.log + run_B3_13of13_after_contract_update.log).
- Shell suite (VerifyIdentity start fence): 35/35.
- MYCAR3 regression + new slot checks (`t_mycar3.py`): 72/72, EN + es-CO, 320 and 390, light and dark: page title, steps 1/2/3 once each in order, honest placeholder with gate off and no card, Get paid solid button vs "Payout ready" row with Edit, Step 3 real button >= 44 px, "0 of 4" / counted app, no "Add your photos", no overflow, card in slot between Step 1 and Step 2 with placeholder hidden for gate ON and for `?preview=driverid`, one Step 1 heading.
- Control: the same MYCAR3 file run against live main passes the 30 checks that precede the card checks and stops at the first card check (live has no card), so the card checks do bite.
Not tested: real Veriff scan, real device, real network, dark-mode screenshots by eye, Max's own harnesses.

## Not in this build (still true)
Server SQL (`server/PROPOSED_NOT_APPLIED_*`) unchanged, unapplied; it carries Max's earlier notes (Truora `reason` vs `reason_code`, badge signature/grants, rollback). Hard-block files untouched (no auth, RLS, payments, schema, OneScore, 8.99, Arena). A background check is NOT added; see options below.

## OPTIONS: criminal background check for drivers in Colombia (for Lee + counsel; nothing built)
What Veriff does: checks the ID document is real and the face matches. It is not a criminal-record check.

A. Driver uploads their own free Policía Nacional "antecedentes judiciales" certificate (PDF).
 - Free, needs only the cédula number, minutes. Driver controls it.
 - Weak: a PDF can be faked or be old. Mitigate: ask for the certificate's validation code and have staff or a vendor check it against the Policía site; require issue date within 30 days.
 - Colombian law on how antecedentes may be requested and used by a private company is a counsel question. Counsel must confirm we may ask for and store it.
B. Truora judicial/background check run by us with the driver's consent.
 - Stronger (we run it, the driver cannot edit it). Truora sells by sales quote; no public price. A quote email to Truora sales is drafted but NOT sent (needs Lee's yes).
 - Store pass/fail + date only, never the record text.
C. Both: A as the free first step at signup, B only for drivers who pass and are about to go live (limits cost to people who matter).
Foreign drivers with no cédula: no Policía certificate exists for them. Use the passport + a certificate from their home country, or Truora's foreign-document checks if quoted; counsel decides if we accept this at all.
Recommendation (for Lee): C. Start with A as a required upload after the Veriff pass, run B for approved drivers once we have the quote. Do not claim "background-checked" in any copy until B (or a verified A) is live; counsel must approve that word (same rule as "verified").
Open facts I could not confirm from public sources: Truora price; exact Policía validation-code flow; whether private use of antecedentes needs the person's written authorization beyond Ley 1581 consent. Counsel to confirm.

## DRAFT: Ley 1581 consent copy (for counsel — not shipped)
Context: Ley 1581 de 2012: a face scan is biometric = sensitive data; consent must be prior, express, specific, and optional to give; we must say what, why, who processes it, how long, and how to ask for deletion. Veriff must be named as processor in the privacy policy.
EN (draft):
"Before you start: to confirm it's you, Veriff, our identity partner, will photograph your ID and take a selfie and compare them. This is sensitive biometric data. We use it only to confirm your identity for driving on One World. We do not see or keep the photos. We keep only the pass/fail result, your name and date of birth as printed on the ID, and the ID's country, type and expiry. You can say no; then we can't approve you as a driver. You can ask to see, fix or delete your data at [contact email]. [ ] I agree to this check."
es-CO (draft):
"Antes de empezar: para confirmar que es usted, Veriff, nuestro aliado de verificación, fotografiará su documento y tomará una selfie para compararlos. Son datos biométricos, que son datos sensibles. Los usamos solo para confirmar su identidad como conductor en One World. No vemos ni guardamos las fotos. Guardamos solo el resultado (aprobado o no), su nombre y fecha de nacimiento como aparecen en el documento, y el país, tipo y vencimiento del documento. Usted puede decir que no; en ese caso no podremos aprobarlo como conductor. Puede pedir ver, corregir o eliminar sus datos en [correo de contacto]. [ ] Autorizo esta verificación."
Counsel to confirm: retention period, the data controller entity and address, the contact channel, cross-border transfer wording (Veriff is outside Colombia), and the policy link.
For the background check (A or B) add a separate, second checkbox and sentence; do not bundle it with the ID consent.

## How to verify
Open `https://app.oneworldlabs.ai/rides/vehicle?preview=driverid` signed in as a driver with a car (after release): Step 1 shows the real card with a Preview note. Tests: `tests/t_id3.py` (+ `hostile.py`), `tests/t_shell.py`; logs in `tests/`.
