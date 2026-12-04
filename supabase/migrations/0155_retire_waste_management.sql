-- Retire collection zones, schedules, and hotspot scoring. Incident reports
-- and historical audit events remain available through their existing APIs.
begin;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid)
      from cron.job where jobname = 'recompute-waste-zone-scores';
  end if;
end;
$$;

CREATE OR REPLACE FUNCTION barangayan_private.guard_incident_write()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
declare
 v_admin boolean;
 v_uid uuid:=(select auth.uid());
 v_photo text;
begin
 if current_user not in ('authenticated','anon') then return new; end if;
 v_admin:=coalesce(public."current_role"()='admin',false);

 if new.category_id is not null and (tg_op='INSERT' or new.category_id is distinct from old.category_id) then
  if not exists(select 1 from public.incident_categories c where c.id=new.category_id and c.barangay_id=new.barangay_id) then
   raise exception 'incident_category_not_in_barangay' using errcode='23514';
  end if;
 end if;

 if v_admin then return new; end if;

 if tg_op='INSERT' then
  if new.status<>'open' or new.confirmation_count<>0 or new.deleted_at is not null or new.resolved_read_at is not null
     or new.reporter_id is distinct from v_uid then
   raise exception 'invalid_initial_incident_state' using errcode='22023';
  end if;
  if cardinality(new.photo_urls)>5 then
   raise exception 'too_many_incident_photos' using errcode='22023';
  end if;
  foreach v_photo in array new.photo_urls loop
   if position('/incident-photos/'||v_uid::text||'/' in v_photo)=0 then
    raise exception 'invalid_incident_photo' using errcode='22023';
   end if;
  end loop;
  return new;
 end if;

 if (to_jsonb(new)-array['deleted_at','status','resolved_read_at','updated_at'])
    is distinct from (to_jsonb(old)-array['deleted_at','status','resolved_read_at','updated_at']) then
  raise exception 'incident_fields_immutable' using errcode='42501';
 end if;
 if new.status is distinct from old.status and not (old.status='open' and new.status='withdrawn') then
  raise exception 'incident_status_controlled' using errcode='42501';
 end if;
 if new.deleted_at is distinct from old.deleted_at and not (old.deleted_at is null and new.deleted_at is not null) then
  raise exception 'incident_not_restorable' using errcode='42501';
 end if;
 if new.resolved_read_at is distinct from old.resolved_read_at and old.status<>'resolved' then
  raise exception 'incident_not_resolved' using errcode='42501';
 end if;
 return new;
end $function$;

alter table public.incidents drop column if exists zone_id;
alter table public.incident_categories drop column if exists is_trash_related;
drop function if exists public.recompute_waste_zone_scores();
drop table if exists public.waste_collection_schedules;
drop table if exists public.waste_zones;

update public.barangays
  set config = config #- '{features,enableWasteNotifications}'
                      #- '{adminAuditLogPreferences,enabledCategories,waste_management}'
  where (config -> 'features') ? 'enableWasteNotifications'
     or (config #> '{adminAuditLogPreferences,enabledCategories}') ? 'waste_management';

update public.faq_articles
  set question = 'How can I find my waste collection schedule?',
      answer = 'Contact your barangay office for current waste collection days and times.'
  where question = 'How do I register for waste collection services?'
    and answer = 'Visit the Waste Management section in the admin portal or contact your barangay office to confirm your zone and pickup schedule. Residents can view their zone schedule in the app under Services.';

notify pgrst, 'reload schema';
commit;
