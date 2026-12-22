# HOME2 candidate (22 Dec 2026)
Base c7f1d68a. Not released. Build id not bumped. No server change.
Apply: `python3 -I patch/apply.py <app-root> [--check]` (any folder; writes nothing unless every edit matches).
11 new chunks (`*-home2.js`), index edited: chunk names plus the English wording in the other-language dictionary.
Side order: link (`/rides?side=driver|passenger`) or the ride just opened, then the member's saved choice, then driver if there is a driver side and no active passenger ride.
Left as "rider" on purpose: legal text in the main file, the background-check consent, the license privacy notice, admin screens, codes and database values.
Tests: tests/ (mocks; they need the shared h.py harness in flow1/t).
