-- Roster and map references from the 30 July 2026 Ampid I interview review.
-- The two locally used sites are listed with unknown operational availability.
begin;

do $roster$
declare
  ampid_id constant uuid := '00000000-0000-0000-0000-000000000001';
  roster_ids constant uuid[] := array[
    '016a61cc-561a-4efe-b5f7-1ce74c6fe69f', -- Barangay covered court (existing record)
    '00000000-0000-0000-0000-00000000c001', -- Ampid I Elementary (existing record)
    '00000000-0000-0000-0000-00000000c005', -- Sunnyville 4
    '00000000-0000-0000-0000-00000000c006'  -- Zone 6
  ]::uuid[];
  archive_ids constant uuid[] := array[
    '00000000-0000-0000-0000-00000000c002', -- San Mateo Civic Center
    '00000000-0000-0000-0000-00000000c003', -- Dulong Bayan Covered Court
    '00000000-0000-0000-0000-00000000c004', -- Malanday National High School
    '7a51e6e0-61cc-4a46-a05c-440880c0a7a4', -- Ampid I Health Center
    '4796d465-f0a6-44d8-b90a-bb275a5c2e02'  -- St. Joseph School
  ]::uuid[];
begin
  -- A blank development database gets the same roster from seed.sql.
  if not exists (select 1 from public.barangays where id = ampid_id) then
    return;
  end if;

  lock table public.evacuation_centers in share row exclusive mode;

  if exists (
    select 1 from public.evacuation_centers
    where barangay_id = ampid_id and deleted_at is null
      and id <> all(roster_ids || archive_ids)
  ) then
    raise exception 'Unexpected unarchived Ampid I evacuation center. Review the roster before applying.';
  end if;

  insert into public.evacuation_centers as center
    (id, barangay_id, name, address, position, pin_color, verified)
  values
    (roster_ids[1], ampid_id, 'Ampid I Barangay Basketball / Covered Court',
      'Barangay Hall compound, J.F. Diaz Avenue, Ampid I, San Mateo, Rizal',
      '{"lat":14.681141,"lng":121.11935}'::jsonb, '#0F6E5B', false),
    (roster_ids[2], ampid_id, 'Ampid I Elementary School, Santa Maria Subdivision',
      'Jupiter Street, Santa Maria Subdivision, Ampid I, San Mateo, Rizal',
      '{"lat":14.67774,"lng":121.116886}'::jsonb, '#1D4ED8', true),
    (roster_ids[3], ampid_id, 'Sunnyville 4 Ynares Multipurpose / Covered Court',
      'Sunnyville 4, Ampid I, San Mateo, Rizal',
      '{"lat":14.6787895,"lng":121.1202047}'::jsonb, '#B45309', false),
    (roster_ids[4], ampid_id, 'Zone 6 Court / Multipurpose Site, Kalayaan',
      '3rd Street, Zone 6, Kalayaan, Ampid I, San Mateo, Rizal',
      '{"lat":14.6847098,"lng":121.1144731}'::jsonb, '#7E22CE', false)
  on conflict (id) do update set
    name = excluded.name,
    address = excluded.address,
    position = excluded.position,
    pin_color = excluded.pin_color,
    is_active = true,
    deleted_at = null,
    availability = case
      when center.position is distinct from excluded.position then 'unknown'
      else center.availability
    end,
    updated_at = now()
  where center.barangay_id = ampid_id
    and (center.name, center.address, center.position, center.pin_color, center.is_active, center.deleted_at is null)
      is distinct from (excluded.name, excluded.address, excluded.position, excluded.pin_color, true, true);

  -- Match the Admin Web archive action and preserve historical references.
  update public.evacuation_centers
  set deleted_at = now(), updated_at = now()
  where barangay_id = ampid_id and id = any(archive_ids) and deleted_at is null;

  if (select count(*) from public.evacuation_centers
      where barangay_id = ampid_id and deleted_at is null and is_active and id = any(roster_ids)) <> 4 then
    raise exception 'The Ampid I evacuation center roster must contain all four planned records.';
  end if;
end $roster$;

commit;
