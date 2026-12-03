import { haversineMiles, type GeoPoint, type PlayingArea } from "../lib/geo.ts";

// Official location pages checked 2026-11-19 and 2026-11-28; reference catalog, not booking inventory.
export const simulatorMetro = {"nyc":{"timezone":"America/New_York","currency":"USD"},"hk":{"timezone":"Asia/Hong_Kong","currency":"HKD"},"london":{"timezone":"Europe/London","currency":"GBP"},"manchester":{"timezone":"Europe/London","currency":"GBP"},"edinburgh":{"timezone":"Europe/London","currency":"GBP"},"los-angeles":{"timezone":"America/Los_Angeles","currency":"USD"},"san-francisco":{"timezone":"America/Los_Angeles","currency":"USD"},"seattle":{"timezone":"America/Los_Angeles","currency":"USD"},"boston":{"timezone":"America/New_York","currency":"USD"},"chicago":{"timezone":"America/Chicago","currency":"USD"},"washington-dc":{"timezone":"America/New_York","currency":"USD"},"philadelphia":{"timezone":"America/New_York","currency":"USD"},"toronto":{"timezone":"America/Toronto","currency":"CAD"},"singapore":{"timezone":"Asia/Singapore","currency":"SGD"},"sydney":{"timezone":"Australia/Sydney","currency":"AUD"},"dubai":{"timezone":"Asia/Dubai","currency":"AED"}} as const;
export type SimulatorCity = keyof typeof simulatorMetro;
export interface SimulatorVenue { id: string; name: string; area: string; address: string; url: string; city: SimulatorCity; timezone: string; coordinates: GeoPoint; maxGroupSize?: 2 | 3 | 6;
  // Exact-location interior only. Store a local asset after confirming reuse rights.
  interiorPhoto?: { src: `/simulators/${string}`; credit?: string };
}
const hkUrl = "https://www.golfzonhk.com/contact-us/";
// Coordinates: NYC Planning GeoSearch and Hong Kong Digital Policy Office Address Lookup Service.
export const simulatorVenues: SimulatorVenue[] = [
 {id:"flatiron",coordinates:{lat:40.739849,lng:-73.995554},maxGroupSize:6,name:"Five Iron Golf",area:"Flatiron",address:"605 6th Ave, New York, NY 10011",url:"https://fiveirongolf.com/locations/nyc-flatiron",city:"nyc",timezone:"America/New_York"},
 {id:"herald",coordinates:{lat:40.74843,lng:-73.989282},name:"Five Iron Golf",area:"Herald Square",address:"883 6th Ave, Floor 3, New York, NY 10001",url:"https://fiveirongolf.com/locations/nyc-herald-square",city:"nyc",timezone:"America/New_York"},
 {id:"five-iron-grand-central",coordinates:{lat:40.750817,lng:-73.977616},name:"Five Iron Golf",area:"Grand Central",address:"101 Park Ave, Floor 3, New York, NY 10017",url:"https://fiveirongolf.com/locations/nyc-grand-central",city:"nyc",timezone:"America/New_York",maxGroupSize:6},
 {id:"five-iron-upper-east-side",coordinates:{lat:40.784106,lng:-73.949708},name:"Five Iron Golf",area:"Upper East Side",address:"1681 3rd Ave, New York, NY 10128",url:"https://fiveirongolf.com/locations/nyc-upper-east-side",city:"nyc",timezone:"America/New_York",maxGroupSize:6},
 {id:"five-iron-long-island-city",coordinates:{lat:40.745886,lng:-73.946227},name:"Five Iron Golf",area:"Long Island City",address:"22-43 Jackson Ave, Long Island City, NY 11101",url:"https://fiveirongolf.com/locations/nyc-long-island-city",city:"nyc",timezone:"America/New_York",maxGroupSize:6},
 {id:"golfzon-social-brooklyn",coordinates:{lat:40.689792,lng:-73.984965},name:"GOLFZON Social",area:"Downtown Brooklyn",address:"15 Hoyt St, Brooklyn, NY 11201",url:"https://golfzonsocial.com/locations/brooklyn/",city:"nyc",timezone:"America/New_York",maxGroupSize:6},
 {id:"x-golf-brooklyn",coordinates:{lat:40.72268,lng:-73.956146},name:"X-Golf",area:"Williamsburg",address:"105 N 13th St, Brooklyn, NY 11249",url:"https://playxgolf.com/locations/brooklyn/",city:"nyc",timezone:"America/New_York",maxGroupSize:6},
 {id:"bklyn-swing",coordinates:{lat:40.619258,lng:-74.008121},name:"BKLYN SWING",area:"Dyker Heights",address:"7613 13th Ave, Brooklyn, NY 11228",url:"https://bklynswing.com/faq/",city:"nyc",timezone:"America/New_York",maxGroupSize:2},
 {id:"golfzon-admiralty",coordinates:{lat:22.27952,lng:114.16508},name:"GOLFZON",area:"Admiralty",address:"Shop 70-79 & 91-97, 2/F, Admiralty Centre, 18 Harcourt Road, Admiralty, Hong Kong",url:hkUrl,city:"hk",timezone:"Asia/Hong_Kong"},
 {id:"golfzon-causeway",coordinates:{lat:22.27547,lng:114.18668},name:"GOLFZON",area:"Causeway Bay",address:"2/F, SCAA Sports Complex, 88 Caroline Hill Road, Hong Kong",url:hkUrl,city:"hk",timezone:"Asia/Hong_Kong"},
 {id:"golfzon-laichikok",coordinates:{lat:22.33611,lng:114.14887},name:"GOLFZON",area:"Lai Chi Kok",address:"Shop 114-127, 1/F, D2 Place ONE, 9 Cheung Yee St., Lai Chi Kok, Kowloon",url:hkUrl,city:"hk",timezone:"Asia/Hong_Kong"},
 {id:"golfzon-tste",coordinates:{lat:22.30041,lng:114.1785},name:"GOLFZON",area:"Tsim Sha Tsui East",address:"Shops 147-153, 155 & 156, 1/F, New Mandarin Plaza Shopping Centre, 14 Science Museum Road, Tsim Sha Tsui, Kowloon",url:hkUrl,city:"hk",timezone:"Asia/Hong_Kong"},
 {id:"golfzon-kowloonbay",coordinates:{lat:22.31656,lng:114.2137},name:"GOLFZON",area:"Kowloon Bay",address:"Shop 11, 1/F, 77 Hoi Bun Road, The Quayside, Kowloon East",url:hkUrl,city:"hk",timezone:"Asia/Hong_Kong"},
 // Additional operator-verified venues, 2026-11-30. UK pins use the postcode centroid.
 {id:"five-iron-fidi",coordinates:{lat:40.703812,lng:-74.011962},maxGroupSize:6,name:"Five Iron Golf",area:"Financial District",address:"22 Stone St, New York, NY 10004",url:"https://fiveirongolf.com/locations/nyc-fidi",city:"nyc",timezone:"America/New_York"},
 {id:"chelsea-piers",coordinates:{lat:40.7456,lng:-74.00997},name:"Chelsea Piers Golf Club",area:"Chelsea",address:"Pier 59, 18th St and Hudson River Park, New York, NY 10011",url:"https://www.chelseapiers.com/golfclub-chelsea/golf-simulators",city:"nyc",timezone:"America/New_York"},
 {id:"shots-factory-hku",coordinates:{lat:22.28718,lng:114.13587},name:"Shots Factory",area:"HKU",address:"2109, 21/F, Hong Kong Plaza, 188 Connaught Road West, Hong Kong",url:"https://shots-factory.com/",city:"hk",timezone:"Asia/Hong_Kong"},
 {id:"shots-factory-wanchai",coordinates:{lat:22.27801,lng:114.17874},name:"Shots Factory",area:"Wan Chai",address:"9/F, Plaza 228, 228 Wanchai Road, Hong Kong",url:"https://shots-factory.com/",city:"hk",timezone:"Asia/Hong_Kong"},
 {id:"optimus-causeway-bay",coordinates:{lat:22.28716,lng:114.19015},maxGroupSize:3,name:"Optimus Golf Performance",area:"Causeway Bay",address:"Units 5B & 5C, Victoria Centre, 15 Watson Road, Causeway Bay, Hong Kong",url:"https://www.ogp.hk/service/indoorgolf-simulators",city:"hk",timezone:"Asia/Hong_Kong"},
 {id:"pitch-soho",coordinates:{lat:51.513252,lng:-0.133253},name:"Pitch Golf",area:"Soho",address:"12 Meard Street, London W1F 0EQ",url:"https://london.pitchgolf.com/venue/soho-clubhouse/",city:"london",timezone:"Europe/London"},
 {id:"pitch-city",coordinates:{lat:51.515132,lng:-0.082529},name:"Pitch Golf",area:"City of London",address:"62 Bishopsgate, London EC2N 4AW",url:"https://london.pitchgolf.com/venue/city/",city:"london",timezone:"Europe/London"},
 {id:"pitch-wharf",coordinates:{lat:51.503691,lng:-0.014911},name:"Pitch Golf",area:"Canary Wharf",address:"30 Churchill Place, London E14 5RE",url:"https://london.pitchgolf.com/venue/canary-wharf/",city:"london",timezone:"Europe/London"},
 {id:"five-iron-liverpool-street",coordinates:{lat:51.519362,lng:-0.08496},name:"Five Iron Golf",area:"Liverpool Street",address:"1 Finsbury Avenue, Broadgate, London EC2M 2PF",url:"https://fiveirongolf.co.uk/",city:"london",timezone:"Europe/London"},
 {id:"pitch-manchester",coordinates:{lat:53.478835,lng:-2.255989},name:"Pitch Golf",area:"Goods Yard",address:"2 Goods Yard, Manchester M3 3BG",url:"https://manchester.pitchgolf.com/venue/manchester/",city:"manchester",timezone:"Europe/London"},
 {id:"podgolf-fort-kinnaird",coordinates:{lat:55.934248,lng:-3.103844},name:"PodGolf",area:"Fort Kinnaird",address:"Fort Kinnaird, Newcraighall Road, Edinburgh EH15 3RD",url:"https://www.podgolf.co.uk/edinburgh",city:"edinburgh",timezone:"Europe/London"},
 // More publicly bookable venues; operator websites verified 2026-11-30.
 {"id":"city-golf-koreatown","coordinates":{"lat":34.063524,"lng":-118.297995},"name":"The City Golf","area":"Koreatown","address":"3500 W 6th St, Suite 238, Los Angeles, CA 90020","url":"https://www.thecitygolf.com/","city":"los-angeles","timezone":"America/Los_Angeles"},
 {"id":"city-golf-sherman-oaks","coordinates":{"lat":34.15357,"lng":-118.465077},"name":"The City Golf","area":"Sherman Oaks","address":"15250 Ventura Blvd, Suite 130, Sherman Oaks, CA 91403","url":"https://www.thecitygolf.com/","city":"los-angeles","timezone":"America/Los_Angeles"},
 {"id":"city-golf-west-la","coordinates":{"lat":34.036423,"lng":-118.44409},"name":"The City Golf","area":"West LA","address":"11500 W Olympic Blvd, Suite 100, Los Angeles, CA 90064","url":"https://www.thecitygolf.com/","city":"los-angeles","timezone":"America/Los_Angeles"},
 {"id":"supar-koreatown","coordinates":{"lat":34.061637,"lng":-118.313689},"name":"SUPAR Golf Studio","area":"Koreatown","address":"3980 Wilshire Blvd, Suite C2, Los Angeles, CA 90010","url":"https://www.supargolf.com/","city":"los-angeles","timezone":"America/Los_Angeles","maxGroupSize":2},
 {"id":"swing-factory-la","coordinates":{"lat":34.04525,"lng":-118.254972},"name":"Swing Factory Golf","area":"Downtown LA","address":"742 S Hill St, Suite 500, Los Angeles, CA 90014","url":"https://swingfactorygolf.com/","city":"los-angeles","timezone":"America/Los_Angeles"},
 {"id":"five-iron-chicago-loop","coordinates":{"lat":41.884317,"lng":-87.62916},"name":"Five Iron Golf","area":"The Loop","address":"108 N State St, Suite 200, Chicago, IL 60602","url":"https://fiveirongolf.com/locations/chicago-the-loop","city":"chicago","timezone":"America/Chicago","maxGroupSize":6},
 {"id":"five-iron-chicago-river-north","coordinates":{"lat":41.892831,"lng":-87.629404},"name":"Five Iron Golf","area":"River North","address":"609 N Dearborn St, Chicago, IL 60654","url":"https://fiveirongolf.com/locations/chicago-river-north","city":"chicago","timezone":"America/Chicago","maxGroupSize":6},
 {"id":"five-iron-boston-government","coordinates":{"lat":42.359315,"lng":-71.058019},"name":"Five Iron Golf","area":"Government Center","address":"1 Washington St, Boston, MA 02108","url":"https://fiveirongolf.com/locations/boston-government-center","city":"boston","timezone":"America/New_York","maxGroupSize":6},
 {"id":"five-iron-boston-seaport","coordinates":{"lat":42.349339,"lng":-71.048888},"name":"Five Iron Golf","area":"Seaport","address":"311 Summer St, Boston, MA 02210","url":"https://fiveirongolf.com/locations/boston-seaport","city":"boston","timezone":"America/New_York","maxGroupSize":6},
 {"id":"studio-golf-sf","coordinates":{"lat":37.790841,"lng":-122.396311},"name":"Studio Golf","area":"Financial District","address":"350 Mission St, San Francisco, CA 94105","url":"https://www.studiogolfsf.com/golf","city":"san-francisco","timezone":"America/Los_Angeles"},
 {"id":"eagle-club-sf","coordinates":{"lat":37.788674,"lng":-122.42096},"name":"Eagle Club Indoor Golf","area":"Polk Gulch","address":"1440 Bush St, Suite B, San Francisco, CA 94109","url":"https://eagleclubig.com/contact-us/","city":"san-francisco","timezone":"America/Los_Angeles"},
 {"id":"five-iron-seattle","coordinates":{"lat":47.614406,"lng":-122.318233},"name":"Five Iron Golf","area":"Capitol Hill","address":"1525 11th Ave, Suite 100, Seattle, WA 98122","url":"https://fiveirongolf.com/locations/seattle-capitol-hill","city":"seattle","timezone":"America/Los_Angeles","maxGroupSize":6},
 {"id":"five-iron-dc","coordinates":{"lat":38.896967,"lng":-77.021844},"name":"Five Iron Golf","area":"Penn Quarter","address":"575 7th St NW, Washington, DC 20004","url":"https://fiveirongolf.com/locations/dc-penn-quarter","city":"washington-dc","timezone":"America/New_York","maxGroupSize":6},
 {"id":"five-iron-philly","coordinates":{"lat":39.965515,"lng":-75.135251},"name":"Five Iron Golf","area":"Fishtown","address":"27 E Allen St, Philadelphia, PA 19123","url":"https://fiveirongolf.com/locations/philadelphia-fishtown","city":"philadelphia","timezone":"America/New_York","maxGroupSize":6},
 {"id":"6ix-iron-downtown","coordinates":{"lat":43.65313,"lng":-79.37198},"name":"6ix Iron","area":"Old Toronto","address":"142 George St, Toronto, ON, Canada","url":"https://www.6ixiron.com/locations","city":"toronto","timezone":"America/Toronto"},
 {"id":"6ix-iron-yorkville","coordinates":{"lat":43.676109,"lng":-79.402428},"name":"6ix Iron","area":"Yorkville","address":"146 Dupont St, Toronto, ON, Canada","url":"https://www.6ixiron.com/locations","city":"toronto","timezone":"America/Toronto"},
 {"id":"sand-trap-toronto","coordinates":{"lat":43.638297,"lng":-79.431402},"name":"The Sand Trap","area":"Parkdale","address":"1306 King St W, Toronto, ON M6K 1G8","url":"https://www.sandtrap.ca/contact-us/","city":"toronto","timezone":"America/Toronto"},
 {"id":"five-iron-singapore-cecil","coordinates":{"lat":1.27951,"lng":103.848408},"name":"Five Iron Golf","area":"Cecil Street","address":"139 Cecil Street #13-01, Singapore 069539","url":"https://fiveirongolf.sg/cecil-st/","city":"singapore","timezone":"Asia/Singapore","maxGroupSize":6},
 {"id":"partee-golf-science-park","coordinates":{"lat":1.287921,"lng":103.788227},"name":"Partee Golf","area":"Science Park","address":"87 Science Park Drive, #02-01/02, Singapore 118260","url":"https://www.theparteegolf.com/booking","city":"singapore","timezone":"Asia/Singapore"},
 {"id":"golfx-great-world","coordinates":{"lat":1.293476,"lng":103.831976},"name":"GolfX","area":"Great World","address":"1 Kim Seng Promenade #01-158C, Singapore 237994","url":"https://golfxsg.com/","city":"singapore","timezone":"Asia/Singapore"},
 {"id":"golfspace-sydney","coordinates":{"lat":-33.910513,"lng":151.197192},"name":"GolfSpace","area":"Alexandria","address":"29–31 O’Riordan Street, Unit 4, Alexandria NSW 2015","url":"https://golfspace.com.au/book-now/","city":"sydney","timezone":"Australia/Sydney"},
 {"id":"big-swing-alexandria","coordinates":{"lat":-33.919838,"lng":151.191451},"name":"Big Swing Golf","area":"Alexandria","address":"494–504 Gardeners Rd, Unit B, Alexandria NSW 2015","url":"https://bigswinggolf.com.au/booking/","city":"sydney","timezone":"Australia/Sydney"},
 {"id":"five-iron-dubai-westin","coordinates":{"lat":25.093013,"lng":55.148838},"name":"Five Iron Golf","area":"Mina Seyahi","address":"The Westin Dubai Mina Seyahi Beach Resort & Marina, Dubai Marina, Dubai, UAE","url":"https://www.fiveirongolf.ae/pages/five-iron-westin","city":"dubai","timezone":"Asia/Dubai","maxGroupSize":6},
 {"id":"five-iron-dubai-business-bay","coordinates":{"lat":25.186732,"lng":55.29168},"name":"Five Iron Golf","area":"Business Bay","address":"Damac Towers by Paramount, Tower A, Business Bay, Dubai, UAE","url":"https://www.fiveirongolf.ae/pages/five-iron-business-bay","city":"dubai","timezone":"Asia/Dubai","maxGroupSize":6},
 {"id":"7iron-hk","coordinates":{"lat":22.250328,"lng":114.169126},"name":"7Iron HK","area":"Wong Chuk Hang","address":"19A Gee Chang Hong Centre, 65 Wong Chuk Hang Rd, Hong Kong","url":"https://www.7ironhk.com/","city":"hk","timezone":"Asia/Hong_Kong"},
 {"id":"fairways-london-bank","coordinates":{"lat":51.515505,"lng":-0.089951},"name":"Fairways London","area":"Bank","address":"51–53 Coleman Street, London EC2R 5AB","url":"https://www.fairways-london.co.uk/bookavisit","city":"london","timezone":"Europe/London"},
 {"id":"tee-club-salford","coordinates":{"lat":53.470665,"lng":-2.291434},"name":"TeeClub","area":"Salford Quays","address":"Sovereign Point, Quayside, Salford M50 3AX","url":"https://www.tee-club.co.uk/","city":"manchester","timezone":"Europe/London"},
 {"id":"trafford-golf-centre","coordinates":{"lat":53.467828,"lng":-2.356203},"name":"Trafford Golf Centre","area":"TraffordCity","address":"Old Park Lane, TraffordCity, Manchester M17 8PG","url":"https://www.traffordgolfcentre.co.uk/plan-your-visit","city":"manchester","timezone":"Europe/London","maxGroupSize":6},
 {"id":"the-golf-bay-discovery","coordinates":{"lat":22.30812,"lng":114.01701},"name":"The Golf Bay","area":"Discovery Bay","address":"Shop 104A, 1/F, DB North Plaza, 92 Siena Avenue, Hong Kong","url":"https://www.thegolfbay.hk/book-online","city":"hk","timezone":"Asia/Hong_Kong"},
 {"id":"bay247-causeway","coordinates":{"lat":22.27729,"lng":114.18215},"name":"BAY247","area":"Causeway Bay","address":"12/F & 14/F, First Commercial Building, 33 Leighton Road, Causeway Bay, Hong Kong","url":"https://bay-247.com/","city":"hk","timezone":"Asia/Hong_Kong"},
 {"id":"fairway-club-upper-thames","coordinates":{"lat":51.5106,"lng":-0.0926},"name":"The Fairway Club","area":"Upper Thames Street","address":"72 Upper Thames Street, London EC4R 3TA","url":"https://www.thefairwayclub.co.uk/","city":"london","timezone":"Europe/London"},
 {"id":"edinburgh-pleasance","coordinates":{"lat":55.947238,"lng":-3.181714},"name":"University of Edinburgh Sport","area":"The Pleasance","address":"46 Pleasance, Edinburgh EH8 9TJ","url":"https://sport.ed.ac.uk/venues/the-pleasance/","city":"edinburgh","timezone":"Europe/London"},
];
export function simulatorCityForLocation(label: string): SimulatorCity | undefined {
 const s=label.trim().toLowerCase();
 if (/(^|[,\s])(hong kong|kowloon|hk)(?=$|[,\s])/.test(s) || /香港|九龍|九龙/.test(s)) return "hk";
 if (/(^|[,\s])(new york city|new york|nyc|manhattan|brooklyn|queens|bronx|staten island)(?=$|[,\s])/.test(s)) return "nyc";
 // A country-only label or an overseas namesake is not a supported metro.
 const [locality, ...region] = s.split(",").map(part=>part.trim());
 const ukParts = /^(england|scotland|united kingdom|uk|great britain|greater london|city of london|greater manchester|city of edinburgh|lothian|midlothian)$/;
 if (region.every(part=>ukParts.test(part))) {
  if (/^(london|greater london|city of london|canary wharf|london (?:uk|england))$/.test(locality)) return "london";
  if (/^(manchester|greater manchester|manchester (?:uk|england))$/.test(locality)) return "manchester";
  if (/^(edinburgh|city of edinburgh|edinburgh (?:uk|scotland))$/.test(locality)) return "edinburgh";
 }
 const inRegion = (parts: RegExp) => region.every(part => parts.test(part));
 if (inRegion(/^(ca|california|los angeles county|san francisco county|alameda county|san mateo county|united states|us|usa|united states of america)$/)) {
  if (/^(los angeles(?: county)?|west (?:la|los angeles)|downtown (?:la|los angeles)|hollywood|koreatown|sherman oaks|santa monica|culver city|beverly hills|pasadena|glendale|burbank|long beach|monterey park|west hollywood)$/.test(locality)) return "los-angeles";
  if (/^(san francisco|san francisco bay area|south san francisco|daly city|oakland|berkeley)$/.test(locality)) return "san-francisco";
 }
 if (/^chicago(?: metropolitan area)?$/.test(locality) && inRegion(/^(il|illinois|cook county|united states|us|usa|united states of america)$/)) return "chicago";
 if (/^(boston|cambridge|somerville|greater boston)$/.test(locality) && inRegion(/^(ma|massachusetts|suffolk county|middlesex county|united states|us|usa|united states of america)$/) && (locality !== "cambridge" || region.some(p=>/^(ma|massachusetts)$/.test(p)))) return "boston";
 if (locality==="seattle" && inRegion(/^(wa|washington|king county|united states|us|usa|united states of america)$/)) return "seattle";
 if (/^(washington(?: d\.?c\.?)?|d\.?c\.?|district of columbia)$/.test(locality) && inRegion(/^(dc|d\.c\.|district of columbia|united states|us|usa|united states of america)$/) && (locality!=="washington" || region.some(p=>/^(dc|d\.c\.|district of columbia)$/.test(p)))) return "washington-dc";
 if (locality==="philadelphia" && inRegion(/^(pa|pennsylvania|philadelphia county|united states|us|usa|united states of america)$/)) return "philadelphia";
 if (/^(toronto|old toronto|north york|scarborough|etobicoke|greater toronto area)$/.test(locality) && inRegion(/^(on|ontario|canada)$/)) return "toronto";
 if (locality==="singapore" && inRegion(/^(singapore)$/)) return "singapore";
 if (/^(sydney|greater sydney|alexandria|marrickville)$/.test(locality) && inRegion(/^(sydney|nsw|new south wales|australia)$/) && (locality!=="alexandria" || region.length>0)) return "sydney";
 if (locality==="dubai" && inRegion(/^(dubai|dubai emirate|united arab emirates|uae|u\.a\.e\.)$/)) return "dubai";
 return undefined;
}
export function simulatorVenuesForCity(city: SimulatorCity | undefined) { return simulatorVenues.filter(v=>v.city===city); }

// Unverified venues retain the conservative GolfMe group limit, not a claimed bay policy.
export function simulatorCapacities(venue: SimulatorVenue): number[] { return Array.from({length:(venue.maxGroupSize ?? 4)-1},(_,i)=>i+2); }


/** Public venue addresses, not player positions, sessions, or live booking inventory. */
export function simulatorVenuesForMap(area: PlayingArea | undefined, radiusMiles: number): SimulatorVenue[] {
 if (!area) return [];
 if (!area.coords) return simulatorVenuesForCity(simulatorCityForLocation(area.label));
 const center = area.coords;
 return simulatorVenues.filter(venue => haversineMiles(center, venue.coordinates) <= radiusMiles);
}
