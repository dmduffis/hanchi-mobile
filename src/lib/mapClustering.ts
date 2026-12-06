export type ClusterableItem = {
  id: string;
  latitude: number;
  longitude: number;
};

export type MapCluster<T extends ClusterableItem> = {
  kind: "cluster";
  id: string;
  latitude: number;
  longitude: number;
  count: number;
  members: T[];
};

export type MapPin<T extends ClusterableItem> = { kind: "pin"; item: T };

export type MapClusterItem<T extends ClusterableItem> =
  | MapPin<T>
  | MapCluster<T>;

type ClusterSpan = { latitudeDelta: number; longitudeDelta: number };

/**
 * Groups nearby items on a world-anchored grid sized from the visible span, so
 * clusters stay put while panning and only regroup when the zoom changes.
 * `cells` is how many grid cells fit across the viewport — pick it from the
 * pin size and map size. Ids in `pinnedIds` are never merged into a cluster.
 */
export function clusterByGrid<T extends ClusterableItem>(
  items: T[],
  span: ClusterSpan,
  { cells, pinnedIds = [] }: { cells: number; pinnedIds?: string[] },
): MapClusterItem<T>[] {
  const cellH = Math.max(span.latitudeDelta, 1e-6) / cells;
  const cellW = Math.max(span.longitudeDelta, 1e-6) / cells;
  const buckets = new Map<string, T[]>();
  const out: MapClusterItem<T>[] = [];

  for (const item of items) {
    if (pinnedIds.includes(item.id)) {
      out.push({ kind: "pin", item });
      continue;
    }
    const key = `${Math.floor(item.latitude / cellH)}:${Math.floor(item.longitude / cellW)}`;
    const bucket = buckets.get(key);
    if (bucket) bucket.push(item);
    else buckets.set(key, [item]);
  }

  for (const [key, members] of buckets) {
    if (members.length === 1) {
      out.push({ kind: "pin", item: members[0]! });
      continue;
    }
    out.push({
      kind: "cluster",
      id: `cluster-${key}`,
      latitude:
        members.reduce((sum, m) => sum + m.latitude, 0) / members.length,
      longitude:
        members.reduce((sum, m) => sum + m.longitude, 0) / members.length,
      count: members.length,
      members,
    });
  }
  return out;
}
