import { haversineMiles, type GeoPoint, type PlayingArea } from "../lib/geo.ts";

// Official location pages checked 2026-11-19 and 2026-11-28; reference catalog, not booking inventory.
export type SimulatorCity = "nyc" | "hk" | "london" | "manchester" | "edinburgh";
export interface SimulatorVenue { id: string; name: string; area: string; address: string; url: string; city: SimulatorCity; timezone: string; coordinates: GeoPoint; maxGroupSize?: 2 | 3 | 6 }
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
