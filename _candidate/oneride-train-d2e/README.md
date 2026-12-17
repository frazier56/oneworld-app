# Train D2e: location sharing enforced on the server
Migration 20261216c_oneride_train_d2e.sql (APPLIED 16 Dec 2026 via dashboard SQL editor, rolled-back proof PROOF_OK first), rollback file, proof file.
Tests: `ROOT=/tmp/d2e node test/server_stop.test.js old|new [chunk]` — old = D2d (13 pass / 11 fail), new = D2e (50 / 0).
Known intended change: D2c/D2d test "stop issued after the publish settled" no longer applies: Stop is sent at once, the server orders it against any publish.
