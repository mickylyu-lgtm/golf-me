-- Operator-verified simulator reference catalog. No live availability or booking data.
begin;
alter table simulator_private.venues
  drop constraint venues_city_check,
  drop constraint venues_city_timezone_check,
  add constraint venues_city_check check (city in ('nyc','hk','london','manchester','edinburgh','los-angeles','san-francisco','seattle','boston','chicago','washington-dc','philadelphia','toronto','singapore','sydney','dubai')),
  add constraint venues_city_timezone_check check (
    (city in ('nyc','boston','washington-dc','philadelphia') and timezone='America/New_York') or
    (city in ('hk') and timezone='Asia/Hong_Kong') or
    (city in ('london','manchester','edinburgh') and timezone='Europe/London') or
    (city in ('los-angeles','san-francisco','seattle') and timezone='America/Los_Angeles') or
    (city in ('chicago') and timezone='America/Chicago') or
    (city in ('toronto') and timezone='America/Toronto') or
    (city in ('singapore') and timezone='Asia/Singapore') or
    (city in ('sydney') and timezone='Australia/Sydney') or
    (city in ('dubai') and timezone='Asia/Dubai')
  );
insert into simulator_private.venues (id,city,name,address,timezone,max_group_size) values
 ('city-golf-koreatown','los-angeles','The City Golf · Koreatown','3500 W 6th St, Suite 238, Los Angeles, CA 90020','America/Los_Angeles',4),
 ('city-golf-sherman-oaks','los-angeles','The City Golf · Sherman Oaks','15250 Ventura Blvd, Suite 130, Sherman Oaks, CA 91403','America/Los_Angeles',4),
 ('city-golf-west-la','los-angeles','The City Golf · West LA','11500 W Olympic Blvd, Suite 100, Los Angeles, CA 90064','America/Los_Angeles',4),
 ('supar-koreatown','los-angeles','SUPAR Golf Studio · Koreatown','3980 Wilshire Blvd, Suite C2, Los Angeles, CA 90010','America/Los_Angeles',2),
 ('swing-factory-la','los-angeles','Swing Factory Golf · Downtown LA','742 S Hill St, Suite 500, Los Angeles, CA 90014','America/Los_Angeles',4),
 ('five-iron-chicago-loop','chicago','Five Iron Golf · The Loop','108 N State St, Suite 200, Chicago, IL 60602','America/Chicago',6),
 ('five-iron-chicago-river-north','chicago','Five Iron Golf · River North','609 N Dearborn St, Chicago, IL 60654','America/Chicago',6),
 ('five-iron-boston-government','boston','Five Iron Golf · Government Center','1 Washington St, Boston, MA 02108','America/New_York',6),
 ('five-iron-boston-seaport','boston','Five Iron Golf · Seaport','311 Summer St, Boston, MA 02210','America/New_York',6),
 ('studio-golf-sf','san-francisco','Studio Golf · Financial District','350 Mission St, San Francisco, CA 94105','America/Los_Angeles',4),
 ('eagle-club-sf','san-francisco','Eagle Club Indoor Golf · Polk Gulch','1440 Bush St, Suite B, San Francisco, CA 94109','America/Los_Angeles',4),
 ('five-iron-seattle','seattle','Five Iron Golf · Capitol Hill','1525 11th Ave, Suite 100, Seattle, WA 98122','America/Los_Angeles',6),
 ('five-iron-dc','washington-dc','Five Iron Golf · Penn Quarter','575 7th St NW, Washington, DC 20004','America/New_York',6),
 ('five-iron-philly','philadelphia','Five Iron Golf · Fishtown','27 E Allen St, Philadelphia, PA 19123','America/New_York',6),
 ('6ix-iron-downtown','toronto','6ix Iron · Old Toronto','142 George St, Toronto, ON, Canada','America/Toronto',4),
 ('6ix-iron-yorkville','toronto','6ix Iron · Yorkville','146 Dupont St, Toronto, ON, Canada','America/Toronto',4),
 ('sand-trap-toronto','toronto','The Sand Trap · Parkdale','1306 King St W, Toronto, ON M6K 1G8','America/Toronto',4),
 ('five-iron-singapore-cecil','singapore','Five Iron Golf · Cecil Street','139 Cecil Street #13-01, Singapore 069539','Asia/Singapore',6),
 ('partee-golf-science-park','singapore','Partee Golf · Science Park','87 Science Park Drive, #02-01/02, Singapore 118260','Asia/Singapore',4),
 ('golfx-great-world','singapore','GolfX · Great World','1 Kim Seng Promenade #01-158C, Singapore 237994','Asia/Singapore',4),
 ('golfspace-sydney','sydney','GolfSpace · Alexandria','29–31 O’Riordan Street, Unit 4, Alexandria NSW 2015','Australia/Sydney',4),
 ('big-swing-alexandria','sydney','Big Swing Golf · Alexandria','494–504 Gardeners Rd, Unit B, Alexandria NSW 2015','Australia/Sydney',4),
 ('five-iron-dubai-westin','dubai','Five Iron Golf · Mina Seyahi','The Westin Dubai Mina Seyahi Beach Resort & Marina, Dubai Marina, Dubai, UAE','Asia/Dubai',6),
 ('five-iron-dubai-business-bay','dubai','Five Iron Golf · Business Bay','Damac Towers by Paramount, Tower A, Business Bay, Dubai, UAE','Asia/Dubai',6),
 ('7iron-hk','hk','7Iron HK · Wong Chuk Hang','19A Gee Chang Hong Centre, 65 Wong Chuk Hang Rd, Hong Kong','Asia/Hong_Kong',4),
 ('fairways-london-bank','london','Fairways London · Bank','51–53 Coleman Street, London EC2R 5AB','Europe/London',4),
 ('tee-club-salford','manchester','TeeClub · Salford Quays','Sovereign Point, Quayside, Salford M50 3AX','Europe/London',4),
 ('trafford-golf-centre','manchester','Trafford Golf Centre · TraffordCity','Old Park Lane, TraffordCity, Manchester M17 8PG','Europe/London',6),
 ('the-golf-bay-discovery','hk','The Golf Bay · Discovery Bay','Shop 104A, 1/F, DB North Plaza, 92 Siena Avenue, Hong Kong','Asia/Hong_Kong',4),
 ('bay247-causeway','hk','BAY247 · Causeway Bay','12/F & 14/F, First Commercial Building, 33 Leighton Road, Causeway Bay, Hong Kong','Asia/Hong_Kong',4),
 ('fairway-club-upper-thames','london','The Fairway Club · Upper Thames Street','72 Upper Thames Street, London EC4R 3TA','Europe/London',4),
 ('edinburgh-pleasance','edinburgh','University of Edinburgh Sport · The Pleasance','46 Pleasance, Edinburgh EH8 9TJ','Europe/London',4);

-- A NULL city returns only the signed-in golfer's own eligible hosted rounds.
-- Keep the original city filter and the legacy NULL-city eligibility probe.
create or replace function public.list_simulator_sessions_with_price(city text)
 returns table(id uuid,venue_id text,starts_at timestamptz,duration_minutes integer,capacity integer,
 occupied integer,joined boolean,is_host boolean,own_recovery_label text,bay_total_minor integer)
 language plpgsql security definer set search_path='' as $$
#variable_conflict use_variable
declare actor uuid;
begin
 if city is not null then
  return query select l.*, s.bay_total_minor from public.list_simulator_sessions(city) l
   join simulator_private.sessions s on s.id=l.id order by l.starts_at,l.id;
  return;
 end if;
 actor := simulator_private.require_actor();
 return query select s.id,s.venue_id,s.starts_at,s.duration_minutes,s.capacity,
  (select count(*)::integer from simulator_private.participants p where p.session_id=s.id),
  true,true,p.recovery_label,s.bay_total_minor
 from simulator_private.sessions s
 join simulator_private.participants p on p.session_id=s.id and p.user_id=actor
 where s.host_id=actor and s.status='open'
  and s.starts_at>statement_timestamp() and s.starts_at<=statement_timestamp()+interval '180 days'
  and simulator_private.eligible(s.id,actor) is true
 order by s.starts_at,s.id limit 100;
end $$;
commit;
