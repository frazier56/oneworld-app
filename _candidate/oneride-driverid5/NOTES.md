# DRIVERID5 candidate (supersedes DRIVERID4 752e8bc8)
Base: main 7590a1e5 (CarFlow12 + NAV4, build 20261219182518-nav4). Build id 20261219191500-driverid5. Gate oneride_receive stays OFF. Client only, no SQL. Not released.
Same card and shell fence as DRIVERID4. Vehicle-Id4.js is Vehicle-Car11.js plus one import line and the card inside the existing slot. Host swaps only the two Vehicle-Car11.js refs to Vehicle-Id4.js, adds the VerifyIdentity start fence, new build id. NAV4 RideDetail refs untouched (2). Applied with patch/apply_id4.py unchanged.
Tests (own harness, Chromium, mocked Supabase): card+hostile 159/159 + apply-script refusals 8/8 = 167/167; B3 13/13; shell 35/35; MYCAR3 slot 72/72. Not tested: real Veriff, real device, NAV4 flag-on screens, dark mode by eye.
