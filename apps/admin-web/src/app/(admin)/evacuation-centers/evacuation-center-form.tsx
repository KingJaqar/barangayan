'use client';

import { AdminSelect } from '@/components/admin/dropdown/admin-select';

import { ContentFormActions } from '@/components/admin/content-create-panel';
import styles from '@/components/admin/content-forms.module.css';

import { evacuationCenterSchema, EVACUATION_CENTER_FACILITIES, type EvacuationCenterFacility } from '@barangayan/shared';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { logAdminAction } from '@/actions/admin-audit-actions';
import { beginAttempt, notify as toast } from '@/lib/notify';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import { LoadingButtonContent } from '@/components/loading/loading-button-content';
import { EvacuationPinColorField } from './evacuation-pin-color-field';

const inputClass =
  'w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-sm outline-none focus:border-[var(--accent)] dark:border-zinc-700 dark:bg-zinc-800';
const labelClass = 'mb-1 block text-xs font-medium text-zinc-500';

export function EvacuationCenterForm({ barangayId }: { barangayId: string }) {
  const router = useRouter();

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [capacity, setCapacity] = useState('');
  const [currentOccupancy, setCurrentOccupancy] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [contactNumber, setContactNumber] = useState('');
  const [facilities, setFacilities] = useState<EvacuationCenterFacility[]>([]);
  const [verified, setVerified] = useState(false);
  const [pinColor, setPinColor] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function toggleFacility(facility: EvacuationCenterFacility) {
    setFacilities((prev) =>
      prev.includes(facility) ? prev.filter((f) => f !== facility) : [...prev, facility],
    );
  }

  async function handleSubmit(event: React.FormEvent) {
    const toastAttempt = beginAttempt('handleSubmit');
    try {
      event.preventDefault();
      setError(null);

      const parsedLat = lat === '' ? NaN : parseFloat(lat);
      const parsedLng = lng === '' ? NaN : parseFloat(lng);

      const result = evacuationCenterSchema.safeParse({
        name,
        address: address || undefined,
        lat: parsedLat,
        lng: parsedLng,
        capacity: capacity === '' ? null : parseInt(capacity, 10),
        current_occupancy: currentOccupancy === '' ? 0 : parseInt(currentOccupancy, 10),
        is_active: isActive,
        contact_number: contactNumber || undefined,
        facilities,
        verified,
        pin_color: pinColor,
      });

      if (!result.success) {
        toast.error('Review the highlighted fields before continuing.', { id: toastAttempt });
        setError(result.error.issues[0]?.message ?? 'Invalid input');
        return;
      }

      setSubmitting(true);
      const supabase = createSupabaseBrowserClient();
      const { data: insertedCenter, error: insertError } = await supabase
        .from('evacuation_centers')
        .insert({
          barangay_id: barangayId,
          name: result.data.name,
          address: result.data.address || null,
          position: { lat: result.data.lat, lng: result.data.lng },
          capacity: result.data.capacity,
          current_occupancy: result.data.current_occupancy,
          is_active: result.data.is_active,
          contact_number: result.data.contact_number || null,
          facilities: result.data.facilities,
          verified: result.data.verified,
          pin_color: result.data.pin_color,
        })
        .select('id')
        .single();
      setSubmitting(false);

      if (insertError) {
        setError(insertError.message);
        toast.error(`Failed to create center: ${insertError.message}`, { id: toastAttempt });
        return;
      }

      logAdminAction({
        action: 'create',
        entityType: 'evacuation_center',
        entityId: insertedCenter?.id,
        entityLabel: result.data.name,
        metadata: {
          name: result.data.name,
          address: result.data.address || null,
          position: { lat: result.data.lat, lng: result.data.lng },
          capacity: result.data.capacity,
          contact_number: result.data.contact_number || null,
          facilities: result.data.facilities,
          pin_color: result.data.pin_color ?? null,
        },
      }).catch(() => {});

      setName('');
      setAddress('');
      setLat('');
      setLng('');
      setCapacity('');
      setCurrentOccupancy('');
      setIsActive(true);
      setContactNumber('');
      setFacilities([]);
      setVerified(false);
      setPinColor(null);
      toast.success(`Evacuation center created.`, { id: toastAttempt });
      router.refresh();

    } catch {
      toast.warning('The action could not be confirmed. Refresh the record before trying again.', { id: toastAttempt });
    } finally { setSubmitting(false); }
  }

  return (
    <form onSubmit={handleSubmit} className={`${styles.form} grid grid-cols-1 gap-5 sm:grid-cols-2`}>
      <label className="sm:col-span-2 text-sm">
        <span className={labelClass}>Name *</span>
        <input
          className={inputClass}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Ampid 1 Elementary"
          required
        />
      </label>

      <label className="sm:col-span-2 text-sm">
        <span className={labelClass}>Address</span>
        <input
          className={inputClass}
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Street / landmark"
        />
      </label>

      <div className={styles.groupHeading}><h3>Location coordinates</h3></div>

      <label className="text-sm">
        <span className={labelClass}>Latitude *</span>
        <input
          className={inputClass}
          type="number"
          step="0.000001"
          value={lat}
          onChange={(e) => setLat(e.target.value)}
          placeholder="14.684583"
          required
        />
      </label>

      <label className="text-sm">
        <span className={labelClass}>Longitude *</span>
        <input
          className={inputClass}
          type="number"
          step="0.000001"
          value={lng}
          onChange={(e) => setLng(e.target.value)}
          placeholder="121.112071"
          required
        />
      </label>

      <EvacuationPinColorField value={pinColor} onChange={setPinColor} />

      <div className={styles.groupHeading}><h3>Capacity & occupancy</h3></div>

      <label className="text-sm">
        <span className={labelClass}>Capacity</span>
        <input
          className={inputClass}
          type="number"
          value={capacity}
          onChange={(e) => setCapacity(e.target.value)}
          placeholder="e.g. 500"
          min="0"
        />
      </label>

      <label className="text-sm">
        <span className={labelClass}>Current Occupancy</span>
        <input
          className={inputClass}
          type="number"
          value={currentOccupancy}
          onChange={(e) => setCurrentOccupancy(e.target.value)}
          placeholder="Defaults to 0"
          min="0"
        />
      </label>

      <div className={styles.groupHeading}><h3>Contact & status</h3></div>

      <label className="text-sm">
        <span className={labelClass}>Contact Number</span>
        <input
          className={inputClass}
          value={contactNumber}
          onChange={(e) => setContactNumber(e.target.value)}
          placeholder="(02) 8123-4501"
        />
      </label>

      <label className="text-sm">
        <span className={labelClass}>Status</span>
        <AdminSelect kind="status"
          className={inputClass}
          value={isActive ? 'active' : 'inactive'}
          onValueChange={(nextValue) => setIsActive(nextValue === 'active')}>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </AdminSelect>
      </label>

      <label className="flex items-center gap-2 self-end pb-1.5 text-sm">
        <input
          type="checkbox"
          checked={verified}
          onChange={(e) => setVerified(e.target.checked)}
          className="rounded border-zinc-300"
        />
        <span className="font-medium">Verified</span>
      </label>

      <fieldset className="sm:col-span-2 rounded-xl border border-zinc-200 p-5 dark:border-zinc-700">
        <legend className={labelClass}>Facilities</legend>
        <div className="flex flex-wrap gap-x-6 gap-y-3">
          {EVACUATION_CENTER_FACILITIES.map((facility) => (
            <label key={facility} className="flex items-center gap-1.5 text-xs">
              <input
                type="checkbox"
                checked={facilities.includes(facility)}
                onChange={() => toggleFacility(facility)}
                className="rounded border-zinc-300"
              />
              {facility.replace(/_/g, ' ')}
            </label>
          ))}
        </div>
      </fieldset>

      {error ? <p role="alert" className="sm:col-span-2 text-sm text-red-600">{error}</p> : null}

      <ContentFormActions busy={submitting}>
        <button
          type="submit"
          disabled={submitting || !barangayId}
          className="rounded-full bg-[var(--accent)] px-5 py-1.5 text-sm font-semibold text-white disabled:opacity-50"
          aria-busy={submitting}>
          <LoadingButtonContent pending={submitting} pendingLabel="Creating…">Create Center</LoadingButtonContent>
        </button>
      </ContentFormActions>
    </form>
  );
}
