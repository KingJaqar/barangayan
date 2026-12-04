import AsyncStorage from '@react-native-async-storage/async-storage';
import type { PreparedRoutingGraph } from '@barangayan/shared/src/lib/evacuation-routing';
import { useEffect, useRef, useState } from 'react';

const EMPTY: readonly string[] = [];
let pendingWrite: Promise<void> = Promise.resolve();

export function usePersonalRoadBlocks(active: boolean, ownerId: string | null, graph: PreparedRoutingGraph | null) {
  const key = ownerId && graph ? `routing:personal-blocks:${ownerId}:${graph.version}` : null;
  const [entry, setEntry] = useState<{ key: string; ids: readonly string[] | null; error: string | null } | null>(null);
  const [retry, setRetry] = useState(0);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const writes = useRef(new Set<string>());

  useEffect(() => {
    if (!active || key === null || graph === null) return;
    let cancelled = false;
    void pendingWrite.then(() => AsyncStorage.getItem(key)).then(raw => {
      const values: unknown = raw === null ? [] : JSON.parse(raw);
      if (!Array.isArray(values) || !values.every((id: unknown): id is string => typeof id === 'string' && graph.edgeIndex.has(id))) {
        throw new Error('Invalid personal road blocks');
      }
      if (!cancelled) setEntry({ key, ids: [...new Set(values)], error: null });
    }).catch(() => {
      if (!cancelled) setEntry({ key, ids: null, error: 'Could not load your avoided road segments.' });
    });
    return () => {
      cancelled = true;
      setEntry(previous => previous?.key === key ? null : previous);
    };
  }, [active, graph, key, retry]);

  const current = entry?.key === key ? entry : null;
  const ids = current?.ids ?? EMPTY;
  const saving = savingKey === key && key !== null;
  const save = (next: readonly string[]) => {
    if (key === null || writes.current.has(key)) return;
    writes.current.add(key);
    setSavingKey(key);
    const operation = pendingWrite.then(() => AsyncStorage.setItem(key, JSON.stringify(next)));
    pendingWrite = operation.catch(() => {});
    void operation.then(() => {
      setEntry(previous => previous?.key !== key ? previous : { key, ids: next, error: null });
    }, () => {
      setEntry(previous => previous?.key !== key ? previous : { ...previous, error: 'Could not update your avoided road segments.' });
    }).finally(() => {
      writes.current.delete(key);
      setSavingKey(previous => previous === key ? null : previous);
    });
  };

  return {
    enabled: key !== null,
    ready: key === null || (current?.ids != null && !saving),
    ids,
    error: current?.error ?? null,
    saving,
    reload: () => setRetry(value => value + 1),
    clear: () => save(EMPTY),
    avoid: (id: string) => {
      if (current?.ids && graph?.edgeIndex.has(id) && !ids.includes(id)) save([...ids, id]);
    },
  };
}
