import test from "node:test";
import assert from "node:assert/strict";
import { simulatorMatch } from "../src/lib/simulatorMatch.ts";
import { simulatorVenues } from "../src/data/simulatorVenues.ts";
import { createSimulatorSessions, simulatorRpcAllowed, type SimulatorSession } from "../src/lib/simulatorSessions.ts";

const venue = simulatorVenues.find(v=>v.id==="five-iron-grand-central")!;
const base:SimulatorSession={id:"00000000-0000-4000-8000-000000000001", venue_id:venue.id,starts_at:"2026-12-06T01:00:00Z",duration_minutes:60,capacity:4,occupied:1,joined:false,is_host:false};
const host={id:"00000000-0000-4000-8000-000000000002",name:"Example Player",avatar_color:null,avatar_initials:null,photo_url:null,handicap:9};
test("vibe, player handicap and the venue's actual time drive compatibility",()=>{
  const viewer={vibes:["Competitive"] as const, availability:["Weekend Evenings"] as const, handicap:10,playingAreaCoords:venue.coordinates};
  const input={...viewer,vibes:[...viewer.vibes],availability:[...viewer.availability]};
  const match=simulatorMatch(input,{...base,host,vibe:"Competitive"},venue);
  assert.equal(match?.overall,100);
  assert.equal(match?.venueDay,"2026-12-05");
  assert.deepEqual(match?.signals.map(f=>f.key),["vibe","skill","distance","schedule"]);
});
test("does not invent legacy vibes, hidden handicaps or a host's own match",()=>{
  const viewer={vibes:[],availability:[],handicap:15,playingAreaCoords:venue.coordinates};
  assert.equal(simulatorMatch(viewer,{...base,host:{...host,handicap:null}},venue),null);
  assert.equal(simulatorMatch(viewer,{...base,host,is_host:true},venue),null);
  assert.equal(simulatorMatch({...viewer,handicap:null},{...base,host},venue),null);
});
test("V2 transport writes the chosen vibe and does not enable the RPC in recovery",async()=>{
  const calls:{name:string;args:Record<string,unknown>}[]=[];
  const api=createSimulatorSessions(async(name,args)=>{
    calls.push({name,args});return {data:name.startsWith("list")?[]:base.id,error:null};
  },true,true);
  await api.create({requestId:base.id,venueId:venue.id,startsAt:base.starts_at,durationMinutes:60,capacity:4,recoveryLabel:"blue-1",vibe:"Networking"});
  await api.list(venue.city);
  await api.listWorldwide();
  await api.listHosted();
  assert.equal(calls[0].args.round_vibe,"Networking");
  assert.deepEqual(calls.map(c=>c.name),["create_simulator_round_v2","list_simulator_rounds_v2","list_open_simulator_rounds_v2","list_simulator_rounds_v2"]);
  for(const {name} of calls) {
    assert.equal(simulatorRpcAllowed("discovery",name),true);
    assert.equal(simulatorRpcAllowed("recovery",name),false);
  }
});
