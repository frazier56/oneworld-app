# D3f — live location sharing split out behind a flag (default OFF)
Base: D3e cec9a74a. Flag `oneride_live_location` = constant `OWLL=false` (RideDetail) / `LIVE=false` (TripShare). No remote override.
OFF: OwShare (driver GPS watch, Share/Stop, ride_share_*) and OwLiveMap (rider marker, ride_driver_location_get polling) are not mounted; public /trip page ignores position fields (server still returns them), shows status, driver, car, plate, destination only.
Kept: address search, route preview, quick replies, Start ride (one-shot distance check), Waze/Maps link-out, Share trip (status only), SOS (one-shot), arrival messages.
Server and migrations unchanged. Build: `node build.js` (inputs from D3e via git). Tests: `ROOT=/tmp/d3f/ node test/off.test.js` (68 checks incl. flag-ON controls); D3 ride/page/price, D2i skew/server_d2h/d2i_ui green; server_d2g is a superseded D2g-era suite (51/21 on D3e too).
