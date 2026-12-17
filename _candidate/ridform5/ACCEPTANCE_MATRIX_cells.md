| act | return<=arrival | return within 24h | outbound state | return state | Send blocked | status line (outbound / return) | red outline | Retry visible | aria-busy | price row |
|---|---|---|---|---|---|---|---|---|---|---|
| Return off | false | false | idle | idle | no | - / - | no | no | false | idle |
| Return off | false | true | idle | idle | no | - / - | no | no | false | idle |
| Return off | true | false | idle | idle | no | - / - | no | no | false | idle |
| Return off | true | true | idle | idle | no | - / - | no | no | false | idle |
| Return on | false | false | pending | pending | YES (zero creates) | - / wait | no | no | true | calculating |
| Return on | false | false | pending | retrying | YES (zero creates) | - / wait | no | no | true | calculating |
| Return on | false | false | pending | stale | YES (zero creates) | - / wait | no | no | true | updating |
| Return on | false | false | pending | ready | no | - / - | no | no | false | ready |
| Return on | false | false | pending | unusable | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | false | false | pending | failed | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | false | false | retrying | pending | YES (zero creates) | - / wait | no | no | true | calculating |
| Return on | false | false | retrying | retrying | YES (zero creates) | - / wait | no | no | true | calculating |
| Return on | false | false | retrying | stale | YES (zero creates) | - / wait | no | no | true | updating |
| Return on | false | false | retrying | ready | no | - / - | no | no | false | ready |
| Return on | false | false | retrying | unusable | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | false | false | retrying | failed | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | false | false | stale | pending | YES (zero creates) | - / wait | no | no | true | updating |
| Return on | false | false | stale | retrying | YES (zero creates) | - / wait | no | no | true | updating |
| Return on | false | false | stale | stale | YES (zero creates) | - / wait | no | no | true | updating |
| Return on | false | false | stale | ready | no | - / - | no | no | false | ready |
| Return on | false | false | stale | unusable | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | false | false | stale | failed | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | false | false | ready | pending | YES (zero creates) | - / wait | no | no | true | calculating |
| Return on | false | false | ready | retrying | YES (zero creates) | - / wait | no | no | true | calculating |
| Return on | false | false | ready | stale | YES (zero creates) | - / wait | no | no | true | updating |
| Return on | false | false | ready | ready | no | - / - | no | no | false | ready |
| Return on | false | false | ready | unusable | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | false | false | ready | failed | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | false | false | unusable | pending | YES (zero creates) | - / wait | no | no | true | calculating |
| Return on | false | false | unusable | retrying | YES (zero creates) | - / wait | no | no | true | calculating |
| Return on | false | false | unusable | stale | YES (zero creates) | - / wait | no | no | true | updating |
| Return on | false | false | unusable | ready | no | - / - | no | no | false | ready |
| Return on | false | false | unusable | unusable | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | false | false | unusable | failed | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | false | false | failed | pending | YES (zero creates) | - / wait | no | no | true | calculating |
| Return on | false | false | failed | retrying | YES (zero creates) | - / wait | no | no | true | calculating |
| Return on | false | false | failed | stale | YES (zero creates) | - / wait | no | no | true | updating |
| Return on | false | false | failed | ready | no | - / - | no | no | false | ready |
| Return on | false | false | failed | unusable | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | false | false | failed | failed | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | false | true | pending | pending | YES (zero creates) | wait / wait | no | no | true | calculating |
| Return on | false | true | pending | retrying | YES (zero creates) | wait / wait | no | no | true | calculating |
| Return on | false | true | pending | stale | YES (zero creates) | wait / wait | no | no | true | updating |
| Return on | false | true | pending | ready | YES (zero creates) | wait / - | no | no | true | calculating |
| Return on | false | true | pending | unusable | YES (zero creates) | wait / bad | no | yes | true | unavailable |
| Return on | false | true | pending | failed | YES (zero creates) | wait / bad | no | yes | true | unavailable |
| Return on | false | true | retrying | pending | YES (zero creates) | wait / wait | no | no | true | calculating |
| Return on | false | true | retrying | retrying | YES (zero creates) | wait / wait | no | no | true | calculating |
| Return on | false | true | retrying | stale | YES (zero creates) | wait / wait | no | no | true | updating |
| Return on | false | true | retrying | ready | YES (zero creates) | wait / - | no | no | true | calculating |
| Return on | false | true | retrying | unusable | YES (zero creates) | wait / bad | no | yes | true | unavailable |
| Return on | false | true | retrying | failed | YES (zero creates) | wait / bad | no | yes | true | unavailable |
| Return on | false | true | stale | pending | YES (zero creates) | wait / wait | no | no | true | updating |
| Return on | false | true | stale | retrying | YES (zero creates) | wait / wait | no | no | true | updating |
| Return on | false | true | stale | stale | YES (zero creates) | wait / wait | no | no | true | updating |
| Return on | false | true | stale | ready | YES (zero creates) | wait / - | no | no | true | updating |
| Return on | false | true | stale | unusable | YES (zero creates) | wait / bad | no | yes | true | unavailable |
| Return on | false | true | stale | failed | YES (zero creates) | wait / bad | no | yes | true | unavailable |
| Return on | false | true | ready | pending | YES (zero creates) | - / wait | no | no | true | calculating |
| Return on | false | true | ready | retrying | YES (zero creates) | - / wait | no | no | true | calculating |
| Return on | false | true | ready | stale | YES (zero creates) | - / wait | no | no | true | updating |
| Return on | false | true | ready | ready | no | - / - | no | no | false | ready |
| Return on | false | true | ready | unusable | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | false | true | ready | failed | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | false | true | unusable | pending | YES (zero creates) | bad / wait | yes | yes | true | unavailable |
| Return on | false | true | unusable | retrying | YES (zero creates) | bad / wait | yes | yes | true | unavailable |
| Return on | false | true | unusable | stale | YES (zero creates) | bad / wait | yes | yes | true | unavailable |
| Return on | false | true | unusable | ready | YES (zero creates) | bad / - | yes | yes | false | unavailable |
| Return on | false | true | unusable | unusable | YES (zero creates) | bad / bad | yes | yes | false | unavailable |
| Return on | false | true | unusable | failed | YES (zero creates) | bad / bad | yes | yes | false | unavailable |
| Return on | false | true | failed | pending | YES (zero creates) | bad / wait | yes | yes | true | unavailable |
| Return on | false | true | failed | retrying | YES (zero creates) | bad / wait | yes | yes | true | unavailable |
| Return on | false | true | failed | stale | YES (zero creates) | bad / wait | yes | yes | true | unavailable |
| Return on | false | true | failed | ready | YES (zero creates) | bad / - | yes | yes | false | unavailable |
| Return on | false | true | failed | unusable | YES (zero creates) | bad / bad | yes | yes | false | unavailable |
| Return on | false | true | failed | failed | YES (zero creates) | bad / bad | yes | yes | false | unavailable |
| Return on | true | false | pending | pending | YES (zero creates) | - / wait | no | no | true | calculating |
| Return on | true | false | pending | retrying | YES (zero creates) | - / wait | no | no | true | calculating |
| Return on | true | false | pending | stale | YES (zero creates) | - / wait | no | no | true | updating |
| Return on | true | false | pending | ready | no | - / - | no | no | false | ready |
| Return on | true | false | pending | unusable | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | true | false | pending | failed | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | true | false | retrying | pending | YES (zero creates) | - / wait | no | no | true | calculating |
| Return on | true | false | retrying | retrying | YES (zero creates) | - / wait | no | no | true | calculating |
| Return on | true | false | retrying | stale | YES (zero creates) | - / wait | no | no | true | updating |
| Return on | true | false | retrying | ready | no | - / - | no | no | false | ready |
| Return on | true | false | retrying | unusable | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | true | false | retrying | failed | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | true | false | stale | pending | YES (zero creates) | - / wait | no | no | true | updating |
| Return on | true | false | stale | retrying | YES (zero creates) | - / wait | no | no | true | updating |
| Return on | true | false | stale | stale | YES (zero creates) | - / wait | no | no | true | updating |
| Return on | true | false | stale | ready | no | - / - | no | no | false | ready |
| Return on | true | false | stale | unusable | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | true | false | stale | failed | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | true | false | ready | pending | YES (zero creates) | - / wait | no | no | true | calculating |
| Return on | true | false | ready | retrying | YES (zero creates) | - / wait | no | no | true | calculating |
| Return on | true | false | ready | stale | YES (zero creates) | - / wait | no | no | true | updating |
| Return on | true | false | ready | ready | no | - / - | no | no | false | ready |
| Return on | true | false | ready | unusable | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | true | false | ready | failed | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | true | false | unusable | pending | YES (zero creates) | - / wait | no | no | true | calculating |
| Return on | true | false | unusable | retrying | YES (zero creates) | - / wait | no | no | true | calculating |
| Return on | true | false | unusable | stale | YES (zero creates) | - / wait | no | no | true | updating |
| Return on | true | false | unusable | ready | no | - / - | no | no | false | ready |
| Return on | true | false | unusable | unusable | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | true | false | unusable | failed | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | true | false | failed | pending | YES (zero creates) | - / wait | no | no | true | calculating |
| Return on | true | false | failed | retrying | YES (zero creates) | - / wait | no | no | true | calculating |
| Return on | true | false | failed | stale | YES (zero creates) | - / wait | no | no | true | updating |
| Return on | true | false | failed | ready | no | - / - | no | no | false | ready |
| Return on | true | false | failed | unusable | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | true | false | failed | failed | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | true | true | pending | pending | YES (zero creates) | - / wait | no | no | true | calculating |
| Return on | true | true | pending | retrying | YES (zero creates) | - / wait | no | no | true | calculating |
| Return on | true | true | pending | stale | YES (zero creates) | - / wait | no | no | true | updating |
| Return on | true | true | pending | ready | no | - / - | no | no | false | ready |
| Return on | true | true | pending | unusable | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | true | true | pending | failed | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | true | true | retrying | pending | YES (zero creates) | - / wait | no | no | true | calculating |
| Return on | true | true | retrying | retrying | YES (zero creates) | - / wait | no | no | true | calculating |
| Return on | true | true | retrying | stale | YES (zero creates) | - / wait | no | no | true | updating |
| Return on | true | true | retrying | ready | no | - / - | no | no | false | ready |
| Return on | true | true | retrying | unusable | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | true | true | retrying | failed | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | true | true | stale | pending | YES (zero creates) | - / wait | no | no | true | updating |
| Return on | true | true | stale | retrying | YES (zero creates) | - / wait | no | no | true | updating |
| Return on | true | true | stale | stale | YES (zero creates) | - / wait | no | no | true | updating |
| Return on | true | true | stale | ready | no | - / - | no | no | false | ready |
| Return on | true | true | stale | unusable | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | true | true | stale | failed | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | true | true | ready | pending | YES (zero creates) | - / wait | no | no | true | calculating |
| Return on | true | true | ready | retrying | YES (zero creates) | - / wait | no | no | true | calculating |
| Return on | true | true | ready | stale | YES (zero creates) | - / wait | no | no | true | updating |
| Return on | true | true | ready | ready | no | - / - | no | no | false | ready |
| Return on | true | true | ready | unusable | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | true | true | ready | failed | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | true | true | unusable | pending | YES (zero creates) | - / wait | no | no | true | calculating |
| Return on | true | true | unusable | retrying | YES (zero creates) | - / wait | no | no | true | calculating |
| Return on | true | true | unusable | stale | YES (zero creates) | - / wait | no | no | true | updating |
| Return on | true | true | unusable | ready | no | - / - | no | no | false | ready |
| Return on | true | true | unusable | unusable | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | true | true | unusable | failed | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | true | true | failed | pending | YES (zero creates) | - / wait | no | no | true | calculating |
| Return on | true | true | failed | retrying | YES (zero creates) | - / wait | no | no | true | calculating |
| Return on | true | true | failed | stale | YES (zero creates) | - / wait | no | no | true | updating |
| Return on | true | true | failed | ready | no | - / - | no | no | false | ready |
| Return on | true | true | failed | unusable | YES (zero creates) | - / bad | no | yes | false | unavailable |
| Return on | true | true | failed | failed | YES (zero creates) | - / bad | no | yes | false | unavailable |
