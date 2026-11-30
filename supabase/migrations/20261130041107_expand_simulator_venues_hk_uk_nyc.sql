-- Operator-verified public simulator venue references, checked 2026-11-30.
-- Reference catalog only: existing visibility, auth, sessions and release flags are unchanged.
begin;

-- The old timezone check references two columns and has PostgreSQL's generated name.
alter table simulator_private.venues
 drop constraint venues_city_check,
 drop constraint venues_check,
 add constraint venues_city_check check (city in ('nyc','hk','london','manchester','edinburgh')),
 add constraint venues_city_timezone_check check (
  (city='nyc' and timezone='America/New_York') or
  (city='hk' and timezone='Asia/Hong_Kong') or
  (city in ('london','manchester','edinburgh') and timezone='Europe/London')
 );

insert into simulator_private.venues (id,city,name,address,timezone,max_group_size) values
 ('five-iron-fidi','nyc','Five Iron Golf · Financial District','22 Stone St, New York, NY 10004','America/New_York',6),
 ('chelsea-piers','nyc','Chelsea Piers Golf Club · Chelsea','Pier 59, 18th St and Hudson River Park, New York, NY 10011','America/New_York',4),
 ('shots-factory-hku','hk','Shots Factory · HKU','2109, 21/F, Hong Kong Plaza, 188 Connaught Road West, Hong Kong','Asia/Hong_Kong',4),
 ('shots-factory-wanchai','hk','Shots Factory · Wan Chai','9/F, Plaza 228, 228 Wanchai Road, Hong Kong','Asia/Hong_Kong',4),
 ('optimus-causeway-bay','hk','Optimus Golf Performance · Causeway Bay','Units 5B & 5C, Victoria Centre, 15 Watson Road, Causeway Bay, Hong Kong','Asia/Hong_Kong',3),
 ('pitch-soho','london','Pitch Golf · Soho','12 Meard Street, London W1F 0EQ','Europe/London',4),
 ('pitch-city','london','Pitch Golf · City of London','62 Bishopsgate, London EC2N 4AW','Europe/London',4),
 ('pitch-wharf','london','Pitch Golf · Canary Wharf','30 Churchill Place, London E14 5RE','Europe/London',4),
 ('five-iron-liverpool-street','london','Five Iron Golf · Liverpool Street','1 Finsbury Avenue, Broadgate, London EC2M 2PF','Europe/London',4),
 ('pitch-manchester','manchester','Pitch Golf · Goods Yard','2 Goods Yard, Manchester M3 3BG','Europe/London',4),
 ('podgolf-fort-kinnaird','edinburgh','PodGolf · Fort Kinnaird','Fort Kinnaird, Newcraighall Road, Edinburgh EH15 3RD','Europe/London',4);

commit;
