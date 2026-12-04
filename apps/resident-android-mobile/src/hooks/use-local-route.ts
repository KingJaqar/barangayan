import type { ConfirmedOrigin } from '@barangayan/shared';
import {
  ROUTING_PROFILES,
  planEvacuationRouteAsync,
  planPilotRoutes,
  planRankedWalkingRoutes,
  planVerifiedWalkingRoutes,
  type PilotTravelMode,
  type CancellationToken,
  type RouteResult,
} from '@barangayan/shared/src/lib/evacuation-routing';
import { useEffect, useMemo, useState } from 'react';

import {
  localRoutingInputs,
  type LoadedPack,
  type LocalConditionsProblem,
  type StoredConditions,
} from '@/lib/offline-routing';

import { bundledPilotModeData } from '@/lib/offline-routing-storage';
import { modePilotDigest, walkingPilot } from '@/lib/walking-pilot';
import walkingDepths from '@/lib/walking-pilot-depths.json';

export type LocalRouteState =
  | { status: 'idle' }
  | { status: 'unavailable'; problem: LocalConditionsProblem }
  | { status: 'computing' }
  | { status: 'failed' }
  | { status: 'done'; result: RouteResult | Awaited<ReturnType<typeof planPilotRoutes>> | Awaited<ReturnType<typeof planVerifiedWalkingRoutes>>; computeMs: number };

/** Lets the JS thread render and handle input between search chunks (plan section 4: yield on Hermes). */
const yieldToEventLoop = () => new Promise<void>(resolve => setTimeout(resolve, 0));

/**
 * A route belongs to one origin revision, center, travel mode, segment choice, conditions snapshot
 * and graph. A change cancels the search and withholds its previous result.
 */
export function useLocalRoute(options: {
  active: boolean;
  pack: LoadedPack | null;
  conditions: StoredConditions | null;
  origin: ConfirmedOrigin | null;
  /** null = automatic: the nearest confirmed-available center; the result still ranks every center. */
  centerId: string | null;
  originEdgeId: string | null;
  travelMode: PilotTravelMode;
  avoidEdgeIds: readonly string[];
}): LocalRouteState {
  const { active, pack, conditions, origin, centerId, originEdgeId, travelMode, avoidEdgeIds } = options;
  // Keyed on the snapshot, not the stored wrapper: a refresh that only updates the check time
  // keeps the same snapshot and must not restart the search.
  const snapshot = conditions?.snapshot ?? null;
  const pilotProblem = walkingPilot ? conditions?.pilotProblem : undefined;
  const hasOrigin = origin !== null;
  const inputs = useMemo(() => {
    if (!active || !pack || !hasOrigin) return null;
    if (pilotProblem) return { ok: false as const, problem: pilotProblem };
    if (walkingPilot && snapshot?.graphStatus === 'active' && snapshot.activeGraphVersion !== pack.graph.version) {
      return { ok: false as const, problem: 'graph_not_active' as const };
    }
    return localRoutingInputs(pack.graph, snapshot);
  }, [active, pack, snapshot, hasOrigin, pilotProblem]);

  const lat = origin?.lat;
  const lng = origin?.lng;
  const accuracyMeters = origin?.accuracyMeters ?? null;
  const revision = origin?.revision;
  const owner = useMemo(() => ({ active, pilotProblem, pack, snapshot, lat, lng, accuracyMeters, revision, centerId, originEdgeId, travelMode, avoidEdgeIds }),
    [active, pilotProblem, pack, snapshot, lat, lng, accuracyMeters, revision, centerId, originEdgeId, travelMode, avoidEdgeIds]);
  const [entry, setEntry] = useState<{ owner: typeof owner; state: LocalRouteState } | null>(null);

  useEffect(() => {
    if (!active) return;
    if (pack === null || inputs === null || lat === undefined || lng === undefined || revision === undefined) {
      setEntry({ owner, state: { status: 'idle' } });
      return;
    }
    if (!inputs.ok) {
      setEntry({ owner, state: { status: 'unavailable', problem: inputs.problem } });
      return;
    }
    const token: { aborted: boolean } & CancellationToken = { aborted: false };
    setEntry(previous => previous?.owner === owner && previous.state.status === 'done' ? previous : { owner, state: { status: 'computing' } });
    const started = Date.now();
    // Let the destination commit before synchronous preparation; blur can cancel before it starts.
    const request = { origin: { lat, lng, accuracyMeters, revision }, originEdgeId, centerId, avoidEdgeIds };
    const input = { graph: pack.graph, conditions: inputs.conditions, centers: inputs.centers, request, profile: ROUTING_PROFILES['ampid-fine'] };
    const execution = { cancel: token, yieldControl: yieldToEventLoop };
    void yieldToEventLoop().then(async () => {
      if (token.aborted) return null;
      if (modePilotDigest !== null) {
        // Only the selected-center pilot planner uses the companion. Do not calculate
        // an automatic legacy route while a pilot destination is unset.
        if (centerId === null) {
          setEntry({ owner, state: { status: 'idle' } });
          return null;
        }
        const companion = await bundledPilotModeData(pack, modePilotDigest);
        if (token.aborted) return null;
        if (companion === null) {
          setEntry({ owner, state: { status: 'unavailable', problem: 'mode_pack_incompatible' } });
          return null;
        }
        return planPilotRoutes({ ...input, request: { ...request, centerId } }, travelMode, companion, execution);
      }
      if (walkingPilot && centerId !== null) {
        return planRankedWalkingRoutes({ ...input, mode: 'walking', request: { ...request, centerId }, depths: walkingDepths }, execution);
      }
      if (centerId !== null) {
        return planVerifiedWalkingRoutes({ ...input, request: { ...request, centerId } }, execution);
      }
      return planEvacuationRouteAsync(input, execution);
    }).then(result => {
      if (!token.aborted && result !== null) setEntry({ owner, state: { status: 'done', result, computeMs: Date.now() - started } });
    }).catch(() => {
      if (!token.aborted) setEntry({ owner, state: { status: 'failed' } });
    });
    return () => {
      token.aborted = true;
    };
  }, [active, owner, pack, inputs, lat, lng, accuracyMeters, revision, centerId, originEdgeId, travelMode, avoidEdgeIds]);

  // Effects run after render; never expose an old origin/filter result in that first frame.
  return entry?.owner === owner ? entry.state : { status: active && origin !== null && pack !== null ? 'computing' : 'idle' };
}
