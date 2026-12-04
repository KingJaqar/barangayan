import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { prepareRoutingGraph, type PedestrianAccess, type RoutingGraph, type VehicleTravelMode } from '../src/lib/evacuation-routing.ts';
import { verifyPilotModeData } from '../src/lib/pilot-mode-data.ts';
import { parseOverpassJson } from '../src/lib/routing-pack-builder.ts';

const [, , packDir, output] = process.argv;
if (!packDir || !output) throw new Error('Usage: node packages/shared/scripts/build-novelty-mode-pilot.mts <rebuilt-pack> <output.json>');
const root = fileURLToPath(new URL('../../../', import.meta.url));
const source = join(root, 'data/routing-packs/ampid-1/source');
const config: {
  id: string;
  verification: string;
  osmSha256: string;
  overrides: Record<string, Partial<Record<VehicleTravelMode, PedestrianAccess>>>;
  entrances: unknown;
} = JSON.parse(readFileSync(join(source, 'novelty-mode-pilot.json'), 'utf8'));
const extractText = readFileSync(join(source, 'osm-extract.json'), 'utf8');
const depths: { graphVersion: string; depthMeters: Record<string, number> } =
  JSON.parse(readFileSync(join(root, 'apps/resident-android-mobile/src/lib/walking-pilot-depths.json'), 'utf8'));
const graphText = readFileSync(join(packDir, 'graph.json'), 'utf8');
const manifest: { schemaVersion: number; graphVersion: string; resources: { path: string; sha256: string }[] } =
  JSON.parse(readFileSync(join(packDir, 'manifest.json'), 'utf8'));
const sha256 = (text: string) => createHash('sha256').update(text).digest('hex');
const graphSha256 = sha256(graphText);
const graphValue: RoutingGraph = JSON.parse(graphText);
const graph = prepareRoutingGraph(graphValue);
const extract = parseOverpassJson(JSON.parse(extractText));
if (!graph.ok || !extract.ok || config.verification !== 'synthetic' || config.osmSha256 !== sha256(extractText) ||
    manifest.schemaVersion !== 1 || manifest.graphVersion !== graph.graph.version || depths.graphVersion !== graph.graph.version ||
    !manifest.resources.some(entry => entry.path === 'graph.json' && entry.sha256 === graphSha256)) {
  throw new Error('The extract, walking depths and rebuilt schema-1 graph must match the reviewed fixture inputs.');
}

const roadClasses = new Set(['primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'service', 'living_street']);
const publicAccess = new Set(['yes', 'designated', 'permissive']);
const ways = new Map(extract.value.elements.filter(way => way.type === 'way').map(way => [way.id, way.tags]));
const modes = { motorcycle_tricycle: ['motorcycle', 'motorcar'], car: ['motorcar'] } as const;
function directionFor(tags: Readonly<Record<string, string>>, mode: VehicleTravelMode): PedestrianAccess {
  const keys = ['access', 'vehicle', 'motor_vehicle', ...modes[mode]];
  // Unreviewed restrictions (including conditional, directional and dimensional signs)
  // are excluded from this fixture. A narrower access tag never overrides a denial.
  if (!roadClasses.has(tags.highway) ||
      keys.some(key => tags[key] !== undefined && !publicAccess.has(tags[key])) ||
      Object.keys(tags).some(key => key.endsWith(':conditional') ||
        keys.some(access => key.startsWith(access + ':')) || /^(barrier|maxheight|maxwidth|maxweight|maxlength)(:|$)/.test(key))) return 'none';
  let forward = true;
  let backward = true;
  for (const direction of [tags.oneway ?? (tags.junction === 'roundabout' ? 'yes' : 'no'),
    tags['oneway:vehicle'], tags['oneway:motor_vehicle'], ...modes[mode].map(key => tags['oneway:' + key])]) {
    if (direction === undefined || ['no', 'false', '0'].includes(direction)) continue;
    if (['yes', 'true', '1'].includes(direction)) backward = false;
    else if (direction === '-1') forward = false;
    else return 'none';
  }
  return forward ? (backward ? 'both' : 'forward') : (backward ? 'backward' : 'none');
}

const vehicleAccess: Record<string, Record<VehicleTravelMode, PedestrianAccess>> = {};
const unusedOverrides = new Set(Object.keys(config.overrides));
for (const edge of graph.graph.edges) {
  if (!Object.prototype.hasOwnProperty.call(depths.depthMeters, edge.id) || edge.stairs) continue;
  const way = /^osm:way\/(\d+)\//.exec(edge.sourceRef);
  const tags = way ? ways.get(Number(way[1])) : undefined;
  if (!tags) throw new Error('Missing OSM source for ' + edge.id);
  const override = config.overrides[edge.id];
  const access = { motorcycle_tricycle: directionFor(tags, 'motorcycle_tricycle'), car: directionFor(tags, 'car') };
  if (override) {
    if (Object.keys(override).some(key => !(key in modes))) throw new Error('Unknown vehicle mode on ' + edge.id);
    for (const mode of ['motorcycle_tricycle', 'car'] as const) {
      if (!(mode in override)) continue;
      const value = override[mode];
      if (value === undefined || !(value === 'none' || value === access[mode] ||
          (access[mode] === 'both' && (value === 'forward' || value === 'backward')))) {
        throw new Error('Synthetic override would widen source access for ' + edge.id);
      }
      access[mode] = value;
    }
    unusedOverrides.delete(edge.id);
  }
  vehicleAccess[edge.id] = access;
}
if (unusedOverrides.size > 0) throw new Error('Unknown or out-of-corridor overrides: ' + [...unusedOverrides].join(', '));

const text = JSON.stringify({
  schemaVersion: 1, id: config.id, verification: config.verification, graphVersion: graph.graph.version,
  graphSha256, depthMeters: depths.depthMeters, vehicleAccess, entrances: config.entrances,
});
const digest = sha256(text);
if (!await verifyPilotModeData(text, digest, async value => sha256(value), graph.graph, graphSha256)) {
  throw new Error('Generated pilot companion did not pass the runtime validator.');
}
writeFileSync(output, text);
process.stdout.write(digest + '\n');
