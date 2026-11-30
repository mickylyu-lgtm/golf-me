# Simulator venue catalog expansion • November 30, 2026

Release candidate only. Adds eleven venue references, from 13 to 24:
10 New York City (+2), 8 Hong Kong (+3), 4 London, 1 Manchester, 1 Edinburgh.
UK means these three launch metros, not nationwide coverage. A country-only
search is not assigned to London; unsupported or overseas namesakes do not
get a UK simulator city.

| Metro | New venue references | Operator |
| --- | --- | --- |
| NYC | Five Iron Financial District, Chelsea Piers Golf Club | [Five Iron NYC](https://fiveirongolf.com/locations/nyc-fidi), [Chelsea Piers simulators](https://www.chelseapiers.com/golfclub-chelsea/golf-simulators) |
| Hong Kong | Shots Factory HKU and Wan Chai, Optimus Causeway Bay | [Shots Factory studios](https://shots-factory.com/), [Optimus simulator bays](https://www.ogp.hk/service/indoorgolf-simulators) |
| London | Pitch Soho, Pitch City, Pitch Wharf, Five Iron Liverpool Street | [Pitch London booking](https://london.pitchgolf.com/book/), [Five Iron UK](https://fiveirongolf.co.uk/) |
| Manchester | Pitch Goods Yard | [Pitch Manchester booking](https://manchester.pitchgolf.com/book/) |
| Edinburgh | PodGolf Fort Kinnaird | [PodGolf Edinburgh](https://www.podgolf.co.uk/edinburgh) |

NYC building pins use NYC Planning GeoSearch; Hong Kong building pins use
HK Address Lookup Service. UK pins use public postcode centroids
(Postcodes.io), and the directions action retains the operator's full address.
Optimus's general bay permits three, not the four-person private-room limit.
Five Iron FiDi advertises up to six. Otherwise the conservative default is
four; the UI makes no claim it secures an available bay or guarantees a group
fits. No fees, real-time availability, reservations or venue photos were
added.

Use the existing simulator gates. Apply the additive catalog migration
first in a dedicated staging environment, then check the signed-in host
picker and listing before activating the frontend. The migration preserves
existing auth, policies, private schema, settings, RPC methods and rows.
The rollout sequence is migration first, app second, to prevent host actions
from selecting unsupported IDs. No live migration, settings edit, publish,
or production data access was performed. Application rollback can hide
new choices by restoring the previous frontend; do not delete new catalog
rows once referenced by a hosted session.

Local verification commands:
- `npm run check`
- `node scripts/check-simulator-map-ui.mjs`
- `node scripts/check-simulator-session-ui.mjs`

PostgreSQL 17 scratch rehearsal with synthetic authenticated profiles verified
the additive migration against the exact prior venue migrations, new city
counts, timezone rejection, closed-by-default settings, existing RLS and
schema grants, and create/list/cancel RPC behavior for London and Hong Kong.
