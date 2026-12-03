import type { AvailabilitySlot, GolferProfile } from "../types/index.ts";
import type { SimulatorVenue } from "../data/simulatorVenues.ts";
import type { SimulatorSession } from "./simulatorSessions.ts";
import { haversineMiles } from "./geo.ts";

type MatchViewer = Pick<GolferProfile,"vibes"|"availability"|"handicap"|"playingAreaCoords">;
type Signal = {key:"vibe"|"skill"|"distance"|"schedule";score:number};
type SimMatch = {overall:number; signals:Signal[]; distance?:number; venueDay?:string};

// Don't infer a handicap, a preferred vibe, an exchange rate, or an actual
// bay price. Only score factors for which both the round and viewer have data.
export function simulatorMatch(viewer:MatchViewer, row:SimulatorSession, venue:SimulatorVenue):SimMatch|null {
  if (row.is_host) return null;
  const signals:Signal[]=[];
  if (row.vibe && viewer.vibes.length) signals.push({key:"vibe",score:viewer.vibes[0]===row.vibe?100:viewer.vibes.includes(row.vibe)?75:40});
  const hcp = row.host?.handicap;
  const validHandicap = (value:number|null|undefined):value is number =>
    typeof value==="number" && Number.isFinite(value) && value>=-10 && value<=54;
  if (validHandicap(hcp) && validHandicap(viewer.handicap)) {
    const diff=Math.abs(hcp-viewer.handicap);
    signals.push({key:"skill",score:diff<=3?100:diff<=7?85:diff<=12?65:diff<=20?45:25});
  }
  const mi=viewer.playingAreaCoords ? haversineMiles(viewer.playingAreaCoords,venue.coordinates) : undefined;
  const distance=mi!==undefined && Number.isFinite(mi)?mi:undefined;
  if (distance!==undefined) signals.push({key:"distance",score:distance<=5?100:distance<=10?85:distance<=15?70:distance<=25?50:30});
  let venueDay:string|undefined;
  const starts=new Date(row.starts_at);
  if (viewer.availability.length && Number.isFinite(+starts)) {
    const parts=Object.fromEntries(new Intl.DateTimeFormat("en-US",{
      timeZone:venue.timezone, weekday:"short", year:"numeric",month:"2-digit",day:"2-digit",hour:"numeric",hourCycle:"h23",
    }).formatToParts(starts).map(p=>[p.type,p.value]));
    const hour=Number(parts.hour);
    venueDay=[parts.year,parts.month,parts.day].join("-");
    const slot=((parts.weekday==="Sat" || parts.weekday==="Sun"?"Weekend":"Weekday")+" "+
      (hour<12?"Mornings":hour<17?"Afternoons":"Evenings")) as AvailabilitySlot;
    signals.push({key:"schedule",score:viewer.availability.includes(slot)?100:45});
  }
  if (signals.length<2) return null;
  return {overall:Math.round(signals.reduce((sum,f)=>sum+f.score,0)/signals.length),signals,distance,venueDay};
}
