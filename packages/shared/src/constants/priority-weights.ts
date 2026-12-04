import type { PriorityWeightRule } from '../types/domain';

/**
 * Mirrors the weights in `barangayan_private.record_drive_priority_score()`
 * (supabase/migrations/0105_phase7_administrator_only_scores.sql)
 * — the database is the source of truth for scoring, since there is no admin-configurable
 * weights table yet (see the audit report's ticket #16: "reconcile with priority-weights.ts").
 * There is currently no config UI that reads or writes these values; this constant exists so
 * client code that wants to *display* the scoring rubric doesn't have to duplicate the numbers.
 * If the database weights change, update this file in the same commit.
 */
export const DEFAULT_VACCINATION_PRIORITY_WEIGHTS: PriorityWeightRule[] = [
  { key: 'pwd', label: 'PWD', points: 30 },
  { key: 'senior_citizen', label: 'Senior Citizen (60+)', points: 20 },
  { key: 'infant_toddler', label: 'Infant/Toddler (under 5)', points: 15 },
  { key: 'prior_dose_on_file', label: 'Prior Dose on File', points: 10 },
  { key: 'comorbidity', label: 'Comorbidity (each, capped at 20 total)', points: 5 },
  { key: 'general_public', label: 'General Public', points: 0 },
];
