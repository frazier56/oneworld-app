# DRIVERID3 candidate (rework of DRIVERID2 496d77ba) — PR doc

Branch: `candidate/oneride-driverid3-20261219`. Base: main `7335b405` (MYCAR1, includes CarFlow10).
NAMING: the earlier candidate DRIVERID2 is already 496d77ba, so this build is DRIVERID3. It replaces DRIVERID1 and DRIVERID2.
Status: CANDIDATE for Max. Not released. Gate `oneride_receive` stays OFF. Server file stays PROPOSED_NOT_APPLIED.

## What it does
Step 1 "Verify your identity" in "Get approved" on Driver profile setup. One card: ID photo + selfie, the person turns the
face via the Veriff link, comes back to our page, we store only pass/fail (server side already does that; no images kept).
Visible when gate `oneride_receive` is ON, or when the page has `?preview=driverid` (so Lee can run one real scan with the gate OFF).
With the flag and gate OFF the card shows a "Preview" note and does NOT read the gate. `identity-start` only needs the gate row to exist, not to be enabled (read from the deployed function), so the real scan works.
Guests never see it. The card draws its own Step 1 heading (the page's OwStep), so the numbers stay 1/2/3 and the old dashed placeholder is gone.

## Max's DRIVERID2 496d77ba holds → fixes
1. Held base + duplicate review: re-applied onto live main (CarFlow10 + MYCAR1), not CarFlow3. Only new/changed files: `OwDriverId-Id3.js`, `Vehicle-Id3.js` (= Vehicle-Car10.js with the one slot replaced + import line), `index-WguBc3sX.js` (2 Vehicle refs + shell `VerifyIdentity` start fence + build id), `app-version.json`.
2. Old wrapper / orphan file: `patch/apply_id3.py` builds every output in memory, checks inputs first (host references the input Vehicle chunk exactly twice, exactly one combined `ride-apply-send`, one `OwApply`, slot + step anchors once, Q0 anchors once), checks the staged set (one Send, no old step-1 code, refs, build id once, `node --check` on every staged JS), and only then writes (temp file + rename). Any failure exits non-zero and writes nothing. Hostile tests B4 run it against 8 bad inputs and assert no file appears.
3. Refresh recovery: one owner-scoped single flight (`fl` ref). Background reads (8 s ticks, focus, visibility) are silent, never touch a shared counter, and never mark the button busy. A user press adopts a read in flight. The read's own 12 s timeout always settles it into the stale notice + Retry and releases busy. A reply from a flight that already timed out is ignored (cannot overwrite newer state or show Verified). Immediate 503 and later recovery unchanged.
4. Minor focus: after a stale Retry success the card moves focus to the first USABLE control (not natively disabled, not aria-disabled): Retry/Check again/Start; else the consent checkbox; else the named card (tabindex -1). Never BODY.
Prior DRIVERID1 blocks (Step reapply path, guest eligibility/owner scope, failed refresh + focus, inherited start recovery in shell `VerifyIdentity`, delayed navigation) are kept and re-run (see test log).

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
