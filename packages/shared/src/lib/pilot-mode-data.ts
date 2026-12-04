import type { PedestrianAccess, PilotModeData, PreparedRoutingGraph, VehicleTravelMode } from './evacuation-routing';

const SHA256 = /^[a-f0-9]{64}$/;
const ACCESS: readonly PedestrianAccess[] = ['none', 'both', 'forward', 'backward'];
const CENTER_ID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function access(value: unknown): value is PedestrianAccess {
  return ACCESS.some(direction => direction === value);
}

/** Use the digest of the graph bytes already verified by the pack loader. */
export async function verifyPilotModeData(
  text: string,
  expectedDigest: string,
  sha256: (text: string) => Promise<string>,
  graph: PreparedRoutingGraph,
  graphDigest: string,
): Promise<PilotModeData | null> {
  if (!SHA256.test(expectedDigest) || !SHA256.test(graphDigest) || await sha256(text) !== expectedDigest) return null;
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!record(data) || data.schemaVersion !== 1 || data.verification !== 'synthetic' ||
      typeof data.id !== 'string' || !data.id.trim() || data.graphVersion !== graph.version || data.graphSha256 !== graphDigest ||
      !record(data.depthMeters) || !record(data.vehicleAccess) || !record(data.entrances)) return null;
  const depthMeters: Record<string, number> = {};
  for (const [id, depth] of Object.entries(data.depthMeters)) {
    if (!graph.edgeIndex.has(id) || typeof depth !== 'number' || !Number.isFinite(depth) || depth < 0) return null;
    depthMeters[id] = depth;
  }
  const vehicleAccess = new Map<string, Record<VehicleTravelMode, PedestrianAccess>>();
  for (const [id, entry] of Object.entries(data.vehicleAccess)) {
    const index = graph.edgeIndex.get(id);
    if (index === undefined || graph.edges[index].stairs || !record(entry) ||
        Object.keys(entry).length !== 2 || !access(entry.motorcycle_tricycle) || !access(entry.car)) return null;
    vehicleAccess.set(id, { motorcycle_tricycle: entry.motorcycle_tricycle, car: entry.car });
  }
  const entrances = new Map<string, { walking: string; motorcycle_tricycle?: string; car?: string }>();
  for (const [id, entry] of Object.entries(data.entrances)) {
    if (!CENTER_ID.test(id) || !record(entry) || typeof entry.walking !== 'string' || !graph.nodeIndex.has(entry.walking) ||
        Object.keys(entry).some(key => key !== 'walking' && key !== 'motorcycle_tricycle' && key !== 'car')) return null;
    const mapping: { walking: string; motorcycle_tricycle?: string; car?: string } = { walking: entry.walking };
    for (const mode of ['motorcycle_tricycle', 'car'] as const) {
      if (!(mode in entry)) continue;
      const nodeId = entry[mode];
      if (typeof nodeId !== 'string') return null;
      const node = graph.nodeIndex.get(nodeId);
      if (node === undefined || !graph.adjacency[node].some(index => {
        const direction = vehicleAccess.get(graph.edges[index].id)?.[mode];
        return direction === 'both' || direction === (graph.edgeTo[index] === node ? 'forward' : 'backward');
      })) return null;
      mapping[mode] = nodeId;
    }
    entrances.set(id, mapping);
  }
  return { id: data.id, graphVersion: graph.version, depthMeters, vehicleAccess, entrances };
}
