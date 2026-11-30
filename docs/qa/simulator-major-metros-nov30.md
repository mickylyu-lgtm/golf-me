# Simulator coverage expansion

Release candidate. Expands the catalog from 24 to 56 venues in 16 metros.
Los Angeles has five locations, including The City Golf, SUPAR and Swing
Factory. New markets: Los Angeles, San Francisco, Chicago, Boston, Seattle,
Washington DC, Philadelphia, Toronto, Singapore, Sydney and Dubai.
Hong Kong, London, Manchester and Edinburgh also get additional options.

Each new record links to the operator's site, checked November 30, 2026.
U.S. coordinate sources: Census Address Geocoder or the operator's map.
Toronto and Sydney use matched public addresses (OpenStreetMap/Photon).
Hong Kong uses operator map or HK ALS; UK coordinates use postcode
centroids; Singapore uses operator/building/property maps or OneMap;
Dubai uses the hotel, building and venue maps. Pins indicate public
properties, not exact indoor entrances or real-time booking inventory.

The Play view fetches only the selected metro and the viewer's eligible
hosted rounds, rather than issuing one request for every supported metro.
The legacy eligibility probe, city-based discovery, RLS and recovery
rules stay unchanged. Booking/payment remains outside GolfMe.

Validation: full check, mobile browser fixtures, and disposable PostgreSQL
17 rehearsal with a host and a different signed-in guest. The browser
test covers the LA host picker and opening a NYC hosted round from LA.
The database test covers LA creation and joining, time zone constraints,
and ensuring a non-host cannot see the host-only listing.

Release order: check production is still at the expected branch and schema,
apply the catalog migration, verify counts and grants, align its filename
with the applied migration ledger if needed, then push and verify the site.
Do not apply disposable QA scripts in production.
