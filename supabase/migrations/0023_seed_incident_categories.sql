-- Seed incident_categories for every existing barangay.
--
-- These five categories match SEED_INCIDENT_CATEGORIES in
-- packages/shared/src/constants/incident-categories.ts and the UI colors
-- used by the Maps screen's filter pills. The ON CONFLICT clause makes this
-- idempotent — safe to re-run or apply to a barangay that already has these rows.
--
-- New barangays created after this migration will NOT automatically get these
-- rows; the admin onboarding flow (future) will handle that. This only
-- back-fills existing barangays at deploy time.

insert into public.incident_categories (barangay_id, name, color, icon)
select
  b.id,
  v.name,
  v.color,
  v.icon
from public.barangays b
cross join (values
  ('Damaged Street Light', '#F59E0B', 'bulb-outline'),
  ('Road Damage',          '#EF4444', 'construct-outline'),
  ('Drainage Issue',       '#3B82F6', 'water-outline'),
  ('Illegal Dumping',      '#10B981', 'trash-outline'),
  ('Flooding',             '#6366F1', 'thunderstorm-outline')
) as v(name, color, icon)
on conflict (barangay_id, name) do nothing;
