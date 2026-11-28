import L from "leaflet";
import type { WardDto } from "@/services/master-data.service";

/**
 * Fallback exterior outline of Tỉnh Đồng Nai extracted from the official map
 * ([lat, lng]), replaced with the exact vertex-for-vertex O(N) union outline
 * once /api/v1/wards?includeBoundary=true finishes loading.
 */
export const DONG_NAI_PROVINCE_OUTLINE: L.LatLngTuple[] = [
  [10.90354, 106.85403],
  [10.90187, 106.83946],
  [10.91068, 106.84907],
  [10.91072, 106.82968],
  [10.92591, 106.82454],
  [10.92268, 106.81441],
  [10.92827, 106.81398],
  [10.9291, 106.80307],
  [10.93862, 106.80519],
  [10.95104, 106.78426],
  [10.97033, 106.77706],
  [10.97438, 106.78735],
  [10.96875, 106.7915],
  [10.98333, 106.79212],
  [10.97438, 106.79608],
  [10.97848, 106.80966],
  [11.00994, 106.78897],
  [11.0316, 106.80833],
  [11.03692, 106.82713],
  [11.06438, 106.81391],
  [11.06954, 106.82005],
  [11.07395, 106.84531],
  [11.04971, 106.85656],
  [11.02973, 106.88802],
  [11.03766, 106.90772],
  [11.03239, 106.92313],
  [11.06708, 106.9384],
  [11.07555, 106.94822],
  [11.06874, 106.9615],
  [11.08039, 106.96632],
  [11.08935, 106.95908],
  [11.10014, 106.96146],
  [11.11045, 106.97246],
  [11.11663, 106.97091],
  [11.11887, 106.97881],
  [11.13723, 106.96672],
  [11.14984, 106.96735],
  [11.15512, 106.97924],
  [11.16096, 106.96889],
  [11.17055, 106.9678],
  [11.17544, 106.95512],
  [11.1834, 106.95896],
  [11.19562, 106.9483],
  [11.19776, 106.92279],
  [11.21517, 106.91603],
  [11.22514, 106.93203],
  [11.24844, 106.92462],
  [11.25657, 106.94142],
  [11.27831, 106.93807],
  [11.29794, 106.95153],
  [11.31909, 106.95146],
  [11.3313, 106.96498],
  [11.34553, 106.96327],
  [11.36142, 106.95658],
  [11.36028, 106.92646],
  [11.34699, 106.91886],
  [11.34585, 106.90225],
  [11.33234, 106.89015],
  [11.31273, 106.89251],
  [11.31911, 106.87501],
  [11.33609, 106.87151],
  [11.34697, 106.88031],
  [11.35247, 106.87301],
  [11.38183, 106.87193],
  [11.38537, 106.80683],
  [11.40429, 106.80473],
  [11.40941, 106.78781],
  [11.43241, 106.78926],
  [11.43947, 106.80759],
  [11.45807, 106.82371],
  [11.496, 106.81613],
  [11.4824, 106.77599],
  [11.47475, 106.77192],
  [11.45426, 106.77766],
  [11.44631, 106.76407],
  [11.43734, 106.76233],
  [11.4371, 106.74888],
  [11.42982, 106.74954],
  [11.42677, 106.74072],
  [11.41976, 106.74234],
  [11.40038, 106.7278],
  [11.40691, 106.71951],
  [11.39934, 106.71064],
  [11.40326, 106.69964],
  [11.36307, 106.70137],
  [11.35852, 106.68708],
  [11.36667, 106.64224],
  [11.39147, 106.63685],
  [11.37411, 106.58964],
  [11.38011, 106.57694],
  [11.39442, 106.56543],
  [11.4085, 106.57353],
  [11.43204, 106.56769],
  [11.46179, 106.59841],
  [11.48577, 106.58351],
  [11.47242, 106.56766],
  [11.50434, 106.51876],
  [11.50704, 106.46569],
  [11.50049, 106.45176],
  [11.51432, 106.44503],
  [11.53598, 106.45547],
  [11.54102, 106.44407],
  [11.54849, 106.45539],
  [11.56188, 106.44234],
  [11.56212, 106.4503],
  [11.54879, 106.46138],
  [11.56375, 106.466],
  [11.55634, 106.46848],
  [11.5581, 106.47394],
  [11.58802, 106.46541],
  [11.58618, 106.47701],
  [11.5641, 106.47639],
  [11.55547, 106.4839],
  [11.55544, 106.499],
  [11.56541, 106.50263],
  [11.56123, 106.50804],
  [11.57909, 106.51762],
  [11.58579, 106.5119],
  [11.61274, 106.51254],
  [11.63158, 106.49146],
  [11.6478, 106.49216],
  [11.66243, 106.48166],
  [11.67712, 106.47992],
  [11.68589, 106.44519],
  [11.69057, 106.44711],
  [11.68576, 106.47829],
  [11.69877, 106.47991],
  [11.71321, 106.46384],
  [11.77399, 106.44208],
  [11.81998, 106.46173],
  [11.83438, 106.47466],
  [11.84612, 106.46666],
  [11.86635, 106.46762],
  [11.87969, 106.4767],
  [11.88108, 106.49278],
  [11.98131, 106.44352],
  [11.9873, 106.43075],
  [11.99209, 106.43771],
  [11.98547, 106.46286],
  [11.9986, 106.47308],
  [12.00193, 106.48704],
  [11.9863, 106.50228],
  [11.98127, 106.5219],
  [11.99277, 106.54383],
  [11.9902, 106.56446],
  [11.982, 106.56895],
  [11.98167, 106.66064],
  [12.00132, 106.6817],
  [11.97565, 106.71731],
  [11.98381, 106.721],
  [11.98382, 106.73932],
  [11.99767, 106.75403],
  [12.01994, 106.7677],
  [12.03032, 106.76616],
  [12.09264, 106.81143],
  [12.09411, 106.83987],
  [12.07832, 106.8712],
  [12.08307, 106.90281],
  [12.07141, 106.9343],
  [12.07627, 106.95776],
  [12.09249, 106.97884],
  [12.10322, 107.0107],
  [12.12272, 107.01479],
  [12.13993, 107.05375],
  [12.16518, 107.06508],
  [12.1732, 107.08348],
  [12.18227, 107.0754],
  [12.19403, 107.08114],
  [12.18833, 107.09856],
  [12.22348, 107.11472],
  [12.23609, 107.14196],
  [12.24304, 107.13796],
  [12.28196, 107.15572],
  [12.28533, 107.17636],
  [12.30665, 107.20982],
  [12.30575, 107.2384],
  [12.29598, 107.23359],
  [12.29646, 107.21115],
  [12.18211, 107.22843],
  [12.13835, 107.23264],
  [12.13096, 107.22784],
  [12.12085, 107.23288],
  [12.11804, 107.24403],
  [12.08848, 107.23289],
  [12.04123, 107.2356],
  [12.04528, 107.24429],
  [12.0332, 107.24698],
  [12.02492, 107.25841],
  [12.01997, 107.27571],
  [12.02736, 107.29178],
  [12.01677, 107.29632],
  [12.01178, 107.32183],
  [11.97321, 107.35033],
  [11.9424, 107.3554],
  [11.92492, 107.38277],
  [11.87364, 107.40319],
  [11.86597, 107.42246],
  [11.85086, 107.42336],
  [11.82419, 107.40252],
  [11.81139, 107.40568],
  [11.80453, 107.3929],
  [11.78369, 107.39611],
  [11.77278, 107.38954],
  [11.77847, 107.38374],
  [11.77683, 107.37146],
  [11.75803, 107.35091],
  [11.74647, 107.30282],
  [11.73155, 107.28761],
  [11.70741, 107.28676],
  [11.70022, 107.28113],
  [11.69428, 107.28756],
  [11.66999, 107.26911],
  [11.65918, 107.27549],
  [11.64567, 107.27311],
  [11.62735, 107.30518],
  [11.61466, 107.302],
  [11.60645, 107.30763],
  [11.59164, 107.29877],
  [11.57969, 107.31321],
  [11.5749, 107.30974],
  [11.57869, 107.3036],
  [11.56518, 107.31009],
  [11.56419, 107.33164],
  [11.55443, 107.34212],
  [11.59218, 107.35904],
  [11.58042, 107.36564],
  [11.57512, 107.36166],
  [11.55246, 107.37695],
  [11.53235, 107.3745],
  [11.52565, 107.36745],
  [11.5396, 107.40089],
  [11.52236, 107.4143],
  [11.5297, 107.42496],
  [11.52234, 107.42967],
  [11.5264, 107.43467],
  [11.50808, 107.45055],
  [11.48456, 107.46771],
  [11.48423, 107.46056],
  [11.47123, 107.45879],
  [11.44622, 107.42658],
  [11.43645, 107.42658],
  [11.44216, 107.43856],
  [11.42977, 107.44172],
  [11.4413, 107.44697],
  [11.44707, 107.46657],
  [11.44033, 107.47914],
  [11.40901, 107.482],
  [11.39769, 107.49667],
  [11.39072, 107.48621],
  [11.38555, 107.49546],
  [11.38964, 107.49903],
  [11.38138, 107.50119],
  [11.38291, 107.52268],
  [11.36552, 107.5284],
  [11.37265, 107.5384],
  [11.33163, 107.52985],
  [11.31822, 107.51266],
  [11.32124, 107.49909],
  [11.3146, 107.50488],
  [11.31164, 107.501],
  [11.31059, 107.5179],
  [11.29116, 107.51415],
  [11.25969, 107.52031],
  [11.24126, 107.5001],
  [11.24947, 107.49361],
  [11.22815, 107.49554],
  [11.23043, 107.4843],
  [11.20756, 107.48042],
  [11.20381, 107.47403],
  [11.1985, 107.47733],
  [11.19985, 107.46927],
  [11.18616, 107.46941],
  [11.18351, 107.45908],
  [11.15739, 107.45609],
  [11.14466, 107.4352],
  [11.12155, 107.45355],
  [11.09241, 107.44428],
  [11.09462, 107.4313],
  [11.08998, 107.43291],
  [11.0846, 107.4241],
  [11.07187, 107.42756],
  [11.05697, 107.41634],
  [11.06026, 107.40256],
  [11.0387, 107.44648],
  [11.04769, 107.45481],
  [11.03674, 107.44947],
  [11.02714, 107.45646],
  [11.01725, 107.47357],
  [11.02618, 107.49794],
  [11.02363, 107.50565],
  [11.00197, 107.53126],
  [10.94632, 107.55965],
  [10.87632, 107.56039],
  [10.88009, 107.61752],
  [10.87355, 107.63321],
  [10.87195, 107.56377],
  [10.8434, 107.57758],
  [10.82143, 107.5736],
  [10.78314, 107.53226],
  [10.77723, 107.50495],
  [10.76484, 107.50548],
  [10.77474, 107.50222],
  [10.77402, 107.48626],
  [10.79715, 107.47464],
  [10.79736, 107.4602],
  [10.80898, 107.45484],
  [10.80981, 107.44731],
  [10.77733, 107.42243],
  [10.77972, 107.41295],
  [10.76887, 107.39907],
  [10.73726, 107.37584],
  [10.73464, 107.35896],
  [10.72902, 107.36202],
  [10.72703, 107.35475],
  [10.72271, 107.36369],
  [10.71436, 107.35548],
  [10.68479, 107.35779],
  [10.68122, 107.33341],
  [10.67291, 107.32309],
  [10.67791, 107.3147],
  [10.66788, 107.30749],
  [10.68177, 107.31277],
  [10.6899, 107.30297],
  [10.7016, 107.31039],
  [10.70829, 107.30385],
  [10.71998, 107.30881],
  [10.76056, 107.30384],
  [10.76248, 107.25263],
  [10.74823, 107.24849],
  [10.7658, 107.24889],
  [10.7644, 107.21388],
  [10.78117, 107.21197],
  [10.77788, 107.19666],
  [10.74925, 107.16254],
  [10.75083, 107.14789],
  [10.74252, 107.14791],
  [10.7397, 107.15521],
  [10.69106, 107.14351],
  [10.668, 107.11071],
  [10.65636, 107.10459],
  [10.66184, 107.05329],
  [10.64278, 107.05438],
  [10.65848, 107.04588],
  [10.64916, 107.02587],
  [10.63445, 107.02805],
  [10.63768, 107.01113],
  [10.63226, 107.00848],
  [10.61718, 107.02149],
  [10.60951, 107.00184],
  [10.57915, 106.99289],
  [10.59492, 106.97691],
  [10.61393, 106.9199],
  [10.6541, 106.89294],
  [10.64378, 106.87494],
  [10.64579, 106.85791],
  [10.63271, 106.84993],
  [10.63563, 106.83323],
  [10.66326, 106.81948],
  [10.66949, 106.80953],
  [10.66548, 106.80423],
  [10.67546, 106.80248],
  [10.68434, 106.78267],
  [10.71333, 106.76359],
  [10.7352, 106.76398],
  [10.76023, 106.77836],
  [10.77379, 106.81479],
  [10.79381, 106.83289],
  [10.7884, 106.8439],
  [10.77293, 106.84191],
  [10.78726, 106.8588],
  [10.77842, 106.88441],
  [10.79245, 106.8761],
  [10.79604, 106.86414],
  [10.79676, 106.87445],
  [10.81569, 106.8915],
  [10.86508, 106.86011],
  [10.87781, 106.85911],
  [10.88603, 106.86644],
  [10.88732, 106.85827],
  [10.90354, 106.85403],
];

/** Exact fitBounds envelope matching the 95-unit official Đồng Nai map. */
export const DONG_NAI_BOUNDS: L.LatLngBoundsExpression = [
  [10.57915, 106.43075],
  [12.30665, 107.63321],
];

/** Padded pan/zoom lock envelope keeping map interaction focused on Đồng Nai. */
export const DONG_NAI_MAX_BOUNDS: L.LatLngBoundsExpression = [
  [10.4, 106.23],
  [12.46, 107.82],
];

const WORLD_MASK_RING: L.LatLngTuple[] = [
  [-85, -180],
  [85, -180],
  [85, 180],
  [-85, 180],
];

function signedRingArea(ring: number[][]): number {
  let area = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    area += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1];
  }
  return area / 2;
}

/**
 * Extracts the exact exterior union boundary ([lat, lng][]) in O(N) time by
 * cancelling shared reversed interior arcs between adjacent GeoJSON polygons.
 */
export function computeProvinceOutlineFromWards(
  wards: WardDto[],
): L.LatLngTuple[] {
  const keyPt = (p: number[]) => `${p[0].toFixed(6)},${p[1].toFixed(6)}`;
  const directed = new Map<string, [number[], number[]]>();

  for (const w of wards) {
    const geom = w.boundaryGeoJson;
    if (!geom) continue;
    const rawRings =
      geom.type === "Polygon"
        ? [(geom.coordinates as number[][][])[0]]
        : (geom.coordinates as number[][][][]).map((p) => p[0]);

    for (const raw of rawRings) {
      if (!Array.isArray(raw) || raw.length < 4) continue;
      const ring = signedRingArea(raw) < 0 ? [...raw].reverse() : raw;
      for (let i = 0; i < ring.length - 1; i++) {
        const a = ring[i];
        const b = ring[i + 1];
        const ka = keyPt(a);
        const kb = keyPt(b);
        if (ka === kb) continue;
        const revKey = `${kb}->${ka}`;
        if (directed.has(revKey)) {
          directed.delete(revKey);
        } else {
          directed.set(`${ka}->${kb}`, [a, b]);
        }
      }
    }
  }

  if (directed.size < 4) return DONG_NAI_PROVINCE_OUTLINE;

  const adj = new Map<string, Array<{ a: number[]; b: number[]; used: boolean }>>();
  for (const [a, b] of directed.values()) {
    const ka = keyPt(a);
    const list = adj.get(ka) ?? [];
    list.push({ a, b, used: false });
    adj.set(ka, list);
  }

  let bestLoop: number[][] = [];
  for (const list of adj.values()) {
    for (const edge of list) {
      if (edge.used) continue;
      edge.used = true;
      const loop: number[][] = [edge.a, edge.b];
      let curr = edge.b;
      while (keyPt(curr) !== keyPt(edge.a)) {
        const nextList = adj.get(keyPt(curr)) ?? [];
        const nxt = nextList.find((x) => !x.used);
        if (!nxt) break;
        nxt.used = true;
        loop.push(nxt.b);
        curr = nxt.b;
      }
      if (loop.length > bestLoop.length) bestLoop = loop;
    }
  }

  if (bestLoop.length < 4) return DONG_NAI_PROVINCE_OUTLINE;
  return bestLoop.slice(0, -1).map(([lng, lat]) => [lat, lng]);
}

const ADMINISTRATIVE_PASTEL_PALETTE = [
  "#B9F3B6", // Soft mint green
  "#FAD2A7", // Warm peach
  "#F9C4D2", // Soft rose pink
  "#FEF3A3", // Butter yellow
  "#B7E4F9", // Sky blue
  "#DFC8F7", // Lavender
  "#A9EFE6", // Aqua mint
  "#D7F5A6", // Soft lime
];

/**
 * Graph-colors all loaded wards & communes so adjacent polygons sharing edges
 * never receive the same pastel fill color.
 */
export function assignAdministrativeColors(
  wards: WardDto[],
): Map<string, string> {
  const colorMap = new Map<string, string>();
  if (wards.length === 0) return colorMap;

  // Map rounded vertex key -> list of unit indices touching that vertex
  const vertexOwners = new Map<string, number[]>();
  for (let idx = 0; idx < wards.length; idx++) {
    const geom = wards[idx].boundaryGeoJson;
    if (!geom) continue;
    const rings =
      geom.type === "Polygon"
        ? [(geom.coordinates as number[][][])[0]]
        : (geom.coordinates as number[][][][]).map((p) => p[0]);

    const seenInUnit = new Set<string>();
    for (const ring of rings) {
      if (!Array.isArray(ring)) continue;
      for (const pt of ring) {
        if (!Array.isArray(pt) || pt.length < 2) continue;
        const vk = `${pt[0].toFixed(5)},${pt[1].toFixed(5)}`;
        if (seenInUnit.has(vk)) continue;
        seenInUnit.add(vk);
        const list = vertexOwners.get(vk);
        if (list) list.push(idx);
        else vertexOwners.set(vk, [idx]);
      }
    }
  }

  // Build adjacency sets
  const neighbors: Array<Set<number>> = wards.map(() => new Set<number>());
  for (const owners of vertexOwners.values()) {
    if (owners.length < 2) continue;
    for (let i = 0; i < owners.length; i++) {
      for (let j = i + 1; j < owners.length; j++) {
        neighbors[owners[i]].add(owners[j]);
        neighbors[owners[j]].add(owners[i]);
      }
    }
  }

  // Color highest-degree units first (Welsh-Powell greedy)
  const order = wards
    .map((_, idx) => idx)
    .sort((a, b) => neighbors[b].size - neighbors[a].size);

  const chosenIndex = new Int16Array(wards.length).fill(-1);
  for (const idx of order) {
    const used = new Set<number>();
    for (const nb of neighbors[idx]) {
      if (chosenIndex[nb] >= 0) used.add(chosenIndex[nb]);
    }
    // Slight deterministic offset by unit index so palette distribution stays balanced
    let picked = 0;
    const offset = idx % ADMINISTRATIVE_PASTEL_PALETTE.length;
    for (let step = 0; step < ADMINISTRATIVE_PASTEL_PALETTE.length; step++) {
      const candidate = (offset + step) % ADMINISTRATIVE_PASTEL_PALETTE.length;
      if (!used.has(candidate)) {
        picked = candidate;
        break;
      }
    }
    chosenIndex[idx] = picked;
    colorMap.set(wards[idx].publicId, ADMINISTRATIVE_PASTEL_PALETTE[picked]);
  }

  return colorMap;
}

function pointInRingLngLat(lng: number, lat: number, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    if (
      yi > lat !== yj > lat &&
      lng < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-15) + xi
    ) {
      inside = !inside;
    }
  }
  return inside;
}

function minDistSqToRing(lng: number, lat: number, ring: number[][]): number {
  let best = Infinity;
  for (let i = 0; i < ring.length - 1; i++) {
    const ax = ring[i][0];
    const ay = ring[i][1];
    const bx = ring[i + 1][0];
    const by = ring[i + 1][1];
    const dx = bx - ax;
    const dy = by - ay;
    const l2 = dx * dx + dy * dy;
    const t = l2
      ? Math.max(0, Math.min(1, ((lng - ax) * dx + (lat - ay) * dy) / l2))
      : 0;
    const d2 = (lng - (ax + t * dx)) ** 2 + (lat - (ay + t * dy)) ** 2;
    if (d2 < best) best = d2;
  }
  return best;
}

/**
 * Computes a visually centered interior anchor [lat, lng] inside each ward/commune
 * polygon (pole-of-inaccessibility approximation) so map labels sit cleanly inside.
 */
export function computeWardLabelAnchor(ward: WardDto): L.LatLngTuple {
  const geom = ward.boundaryGeoJson;
  if (!geom) return [ward.centerLat, ward.centerLng];

  const outerRing =
    geom.type === "Polygon"
      ? (geom.coordinates as number[][][])[0]
      : (geom.coordinates as number[][][][])[0]?.[0];

  if (!Array.isArray(outerRing) || outerRing.length < 4) {
    return [ward.centerLat, ward.centerLng];
  }

  if (pointInRingLngLat(ward.centerLng, ward.centerLat, outerRing)) {
    // Check if centroid already has strong edge clearance; still compare against grid
    const [minLng, minLat, maxLng, maxLat] = ward.bbox;
    const steps = 8;
    let bestPt: L.LatLngTuple = [ward.centerLat, ward.centerLng];
    let bestScore = minDistSqToRing(ward.centerLng, ward.centerLat, outerRing);

    for (let r = 1; r < steps; r++) {
      const lat = minLat + ((maxLat - minLat) * r) / steps;
      for (let c = 1; c < steps; c++) {
        const lng = minLng + ((maxLng - minLng) * c) / steps;
        if (!pointInRingLngLat(lng, lat, outerRing)) continue;
        const d2 = minDistSqToRing(lng, lat, outerRing);
        if (d2 > bestScore) {
          bestScore = d2;
          bestPt = [lat, lng];
        }
      }
    }
    return bestPt;
  }

  const [minLng, minLat, maxLng, maxLat] = ward.bbox;
  const steps = 10;
  let bestPt: L.LatLngTuple = [ward.centerLat, ward.centerLng];
  let bestScore = -1;
  for (let r = 1; r < steps; r++) {
    const lat = minLat + ((maxLat - minLat) * r) / steps;
    for (let c = 1; c < steps; c++) {
      const lng = minLng + ((maxLng - minLng) * c) / steps;
      if (!pointInRingLngLat(lng, lat, outerRing)) continue;
      const d2 = minDistSqToRing(lng, lat, outerRing);
      if (d2 > bestScore) {
        bestScore = d2;
        bestPt = [lat, lng];
      }
    }
  }
  return bestPt;
}

export function formatWardMapLabel(ward: WardDto, full: boolean): string {
  if (full) return ward.name;
  if (ward.name.startsWith("Phường ")) {
    return `P. ${ward.name.slice("Phường ".length)}`;
  }
  if (ward.name.startsWith("Xã ")) {
    return `X. ${ward.name.slice("Xã ".length)}`;
  }
  return ward.name;
}

/**
 * Creates a non-interactive province border plus optional dim mask covering
 * everything outside Tỉnh Đồng Nai (hidden in clean administrative mode).
 */
export function createDongNaiFocusMaskLayer(
  outline: L.LatLngTuple[] = DONG_NAI_PROVINCE_OUTLINE,
  showDimMask = true,
): L.LayerGroup {
  const layers: L.Layer[] = [];

  if (showDimMask) {
    layers.push(
      L.polygon([WORLD_MASK_RING, outline], {
        stroke: false,
        fillColor: "#e6eef5",
        fillOpacity: 0.72,
        fillRule: "evenodd",
        interactive: false,
      }),
    );
  }

  layers.push(
    L.polygon(outline, {
      color: "#023E8A",
      weight: showDimMask ? 2 : 2.2,
      opacity: 0.85,
      fill: false,
      interactive: false,
    }),
  );

  return L.layerGroup(layers);
}

const SAFE_CANVAS_PATCHED = Symbol("safeLeafletCanvasPatched");

type LeafletCanvasProto = {
  _ctx?: CanvasRenderingContext2D;
  _map?: L.Map | null;
  _redrawRequest?: number | null;
  _redraw?: () => void;
  _clear?: () => void;
  _destroyContainer?: () => void;
  [SAFE_CANVAS_PATCHED]?: boolean;
};

/**
 * Guards Leaflet's Canvas renderer against redraws after `_destroyContainer()`
 * deletes `_ctx` (e.g., during React StrictMode double-mount or animated teardown).
 */
export function installSafeLeafletCanvasPatch(): void {
  const proto = L.Canvas.prototype as unknown as LeafletCanvasProto;
  if (proto[SAFE_CANVAS_PATCHED]) return;
  proto[SAFE_CANVAS_PATCHED] = true;

  const origRedraw = proto._redraw;
  const origClear = proto._clear;
  const origDestroy = proto._destroyContainer;

  if (origRedraw) {
    proto._redraw = function (this: LeafletCanvasProto) {
      if (!this._map || !this._ctx) {
        this._redrawRequest = null;
        return;
      }
      origRedraw.call(this);
    };
  }

  if (origClear) {
    proto._clear = function (this: LeafletCanvasProto) {
      if (!this._ctx) return;
      origClear.call(this);
    };
  }

  if (origDestroy) {
    proto._destroyContainer = function (this: LeafletCanvasProto) {
      origDestroy.call(this);
      this._redrawRequest = null;
    };
  }
}
