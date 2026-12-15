# Header audit table (390x844, light, EN, signed-in mock, before fix = main 93323d41)

114 routes across events, jobs, home rentals, home sales, onescore, social, agent, business, pay, rides, feed/profile/plans. Method: every element with position:sticky and a top offset (outside the TopBar) is measured at scroll 0 and scroll 400: offset from its flow slot, whether it sticks, background alpha, overflow ancestors.

| Route | Sticky title/back bar | Overlap / double edge |
|---|---|---|
| /agent/alerts | none | no |
| /agent/ask | none | no |
| /agent/calendar | none | no |
| /agent/deals | none | no |
| /agent/messages | none | no |
| /agent/partner | none | no |
| /agent/profile | none | no |
| /agent/roster | none | no |
| /agent/settings | none | no |
| /business/alerts | none | no |
| /business/businesses | none | no |
| /business/customers | none | no |
| /business/leads | none | no |
| /business/messages | none | no |
| /business/money | none | no |
| /business/overview | none | no |
| /business/pipeline | none | no |
| /business/profile | none | no |
| /business/results | none | no |
| /business/services | none | no |
| /business/settings | none | no |
| /business/setup | none | no |
| /business/voice | none | no |
| /events/alerts | none | no |
| /events/calendar | none | no |
| /events/events | none | no |
| /events/events?create=1 | yes | **FAIL: bar pushed 76px over content, does not stick, 85% see-through** (cause: overflow-x-hidden wrapper) |
| /events/hosts | none | no |
| /events/messages | none | no |
| /events/payout | none | no |
| /events/plans | none | no |
| /events/pricing | none | no |
| /events/profile | none | no |
| /events/settings | none | no |
| /events/tickets | none | no |
| /feed | none | no |
| /jobs/alerts | none | no |
| /jobs/calendar | none | no |
| /jobs/find | none | no |
| /jobs/jobs | none | no |
| /jobs/messages | none | no |
| /jobs/money | none | no |
| /jobs/payout | none | no |
| /jobs/plans | none | no |
| /jobs/profile | none | no |
| /jobs/qr | none | no |
| /jobs/reviews | none | no |
| /jobs/settings | none | no |
| /jobs/wallet | none | no |
| /onescore | none | no |
| /pay/activity | none | no |
| /pay/alerts | none | no |
| /pay/catalog | none | no |
| /pay/charge | none | no |
| /pay/closeout | none | no |
| /pay/dashboard | none | no |
| /pay/devices | none | no |
| /pay/in-person | none | no |
| /pay/messages | none | no |
| /pay/money | none | no |
| /pay/person | none | no |
| /pay/profile | none | no |
| /pay/send | none | no |
| /pay/settings | none | no |
| /pay/setup | none | no |
| /pay/staff | none | no |
| /plans | none | no |
| /profile | none | no |
| /rentals/agents | none | no |
| /rentals/alerts | none | no |
| /rentals/calendar | none | no |
| /rentals/compare | none | no |
| /rentals/compare/saved | none | no |
| /rentals/dashboard | none | no |
| /rentals/documents | none | no |
| /rentals/host-profile | none | no |
| /rentals/ideal-home | none | no |
| /rentals/list | none | no |
| /rentals/messages | none | no |
| /rentals/payout | none | no |
| /rentals/plans | none | no |
| /rentals/profile | none | no |
| /rentals/properties | none | no |
| /rentals/renter | none | no |
| /rentals/requests | none | no |
| /rentals/saved | none | no |
| /rentals/settings | none | no |
| /rides/alerts | none | no |
| /rides/drivers | none | no |
| /rides/history | none | no |
| /rides/messages | none | no |
| /rides/money | none | no |
| /rides/payout | none | no |
| /rides/profile | none | no |
| /rides/request | none | no |
| /rides/settings | none | no |
| /rides/vehicle | none | no |
| /sales/agents | none | no |
| /sales/alerts | none | no |
| /sales/buyer | none | no |
| /sales/compare | none | no |
| /sales/dashboard | none | no |
| /sales/documents | none | no |
| /sales/ideal-home | none | no |
| /sales/list | none | no |
| /sales/messages | none | no |
| /sales/plans | none | no |
| /sales/profile | none | no |
| /sales/properties | none | no |
| /sales/requests | none | no |
| /sales/saved | none | no |
| /sales/seller | none | no |
| /sales/settings | none | no |
| /social | none | no |

Same sweep after the fix at 390x844 light EN and 375x667 dark ES: 114 routes, 113 none, 1 sticky bar (create form) = ok.

Hostile test (tests/hostile.py): create form x 2 viewports x light/dark x EN/ES = 8 cases. Before: 8 of 8 FAIL. After: 0 of 8 fail.

Not sticky under the TopBar, so not affected: every other screen. Static check: ThreadScreen (shared messages thread, every app) already uses overflow-x-clip; other sticky top-0 users are inside their own scrolled sheets. A real thread could not be rendered with the mocked backend, so ThreadScreen is checked by source only.
