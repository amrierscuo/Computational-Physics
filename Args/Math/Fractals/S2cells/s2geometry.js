(() => {
  "use strict";

  const MAX_LEVEL = 30;
  const DEG_TO_RAD = Math.PI / 180;
  const RAD_TO_DEG = 180 / Math.PI;
  const EARTH_RADIUS = 6371008.8;

  function latLngToXYZ(latLng) {
    const phi = latLng.lat * DEG_TO_RAD;
    const theta = latLng.lng * DEG_TO_RAD;
    const cosPhi = Math.cos(phi);
    return [Math.cos(theta) * cosPhi, Math.sin(theta) * cosPhi, Math.sin(phi)];
  }

  function xyzToLatLng(xyz) {
    return {
      lat: Math.atan2(xyz[2], Math.hypot(xyz[0], xyz[1])) * RAD_TO_DEG,
      lng: Math.atan2(xyz[1], xyz[0]) * RAD_TO_DEG
    };
  }

  function largestAbsComponent(xyz) {
    const values = xyz.map(Math.abs);
    if (values[0] > values[1]) return values[0] > values[2] ? 0 : 2;
    return values[1] > values[2] ? 1 : 2;
  }

  function faceXYZToUV(face, xyz) {
    switch (face) {
      case 0: return [xyz[1] / xyz[0], xyz[2] / xyz[0]];
      case 1: return [-xyz[0] / xyz[1], xyz[2] / xyz[1]];
      case 2: return [-xyz[0] / xyz[2], -xyz[1] / xyz[2]];
      case 3: return [xyz[2] / xyz[0], xyz[1] / xyz[0]];
      case 4: return [xyz[2] / xyz[1], -xyz[0] / xyz[1]];
      case 5: return [-xyz[1] / xyz[2], -xyz[0] / xyz[2]];
      default: throw new Error("Invalid S2 face");
    }
  }

  function xyzToFaceUV(xyz) {
    let face = largestAbsComponent(xyz);
    if (xyz[face] < 0) face += 3;
    return [face, faceXYZToUV(face, xyz)];
  }

  function faceUVToXYZ(face, uv) {
    const [u, v] = uv;
    switch (face) {
      case 0: return [1, u, v];
      case 1: return [-u, 1, v];
      case 2: return [-u, -v, 1];
      case 3: return [-1, -v, -u];
      case 4: return [v, -1, -u];
      case 5: return [v, u, -1];
      default: throw new Error("Invalid S2 face");
    }
  }

  function singleSTToUV(value) {
    return value >= 0.5
      ? (4 * value * value - 1) / 3
      : (1 - 4 * (1 - value) * (1 - value)) / 3;
  }

  function stToUV(st) {
    return [singleSTToUV(st[0]), singleSTToUV(st[1])];
  }

  function singleUVToST(value) {
    return value >= 0
      ? 0.5 * Math.sqrt(1 + 3 * value)
      : 1 - 0.5 * Math.sqrt(1 - 3 * value);
  }

  function uvToST(uv) {
    return [singleUVToST(uv[0]), singleUVToST(uv[1])];
  }

  function stToIJ(st, level) {
    const size = 2 ** level;
    return st.map(value => Math.max(0, Math.min(size - 1, Math.floor(value * size))));
  }

  function ijToST(ij, level, offsets) {
    const size = 2 ** level;
    return [(ij[0] + offsets[0]) / size, (ij[1] + offsets[1]) / size];
  }

  function pointToHilbertQuads(x, y, level, face) {
    const hilbertMap = {
      a: [[0, "d"], [1, "a"], [3, "b"], [2, "a"]],
      b: [[2, "b"], [1, "b"], [3, "a"], [0, "c"]],
      c: [[2, "c"], [3, "d"], [1, "c"], [0, "b"]],
      d: [[0, "a"], [3, "c"], [1, "d"], [2, "d"]]
    };
    let square = face & 1 ? "d" : "a";
    const positions = [];
    for (let bit = level - 1; bit >= 0; bit -= 1) {
      const mask = 2 ** bit;
      const quadX = x & mask ? 1 : 0;
      const quadY = y & mask ? 1 : 0;
      const next = hilbertMap[square][quadX * 2 + quadY];
      positions.push(next[0]);
      square = next[1];
    }
    return positions;
  }

  function arc(a, b) {
    return 2 * Math.asin(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 2);
  }

  // Area of a triangle on the unit sphere, from its three sides (L'Huilier)
  function triangle(a, b, c) {
    const sides = [arc(b, c), arc(c, a), arc(a, b)];
    const half = (sides[0] + sides[1] + sides[2]) / 2;
    const product = sides.reduce((value, side) => value * Math.tan((half - side) / 2), Math.tan(half / 2));
    return 4 * Math.atan(Math.sqrt(Math.max(0, product)));
  }

  // The part of each face of the cube that a window on the map covers: smallest and largest s and t among its points
  function facesInWindow(latLngs) {
    const points = latLngs.map(latLngToXYZ);
    const faces = [...new Set(points.map(xyz => xyzToFaceUV(xyz)[0]))];
    return faces.map(face => {
      const axis = face % 3;
      const side = face < 3 ? 1 : -1;
      const st = points.filter(xyz => xyz[axis] * side > 0).map(xyz => uvToST(faceXYZToUV(face, xyz)));
      const range = [0, 1].map(k => [
        Math.max(0, st.reduce((low, point) => Math.min(low, point[k]), 1)),
        Math.min(1, st.reduce((high, point) => Math.max(high, point[k]), 0))
      ]);
      return { face, range };
    });
  }

  // The lines of a level that cross a window, each one once and whole. With skip = 8 every eighth line is left out:
  // at level 17 those are the borders of level 14
  function gridLines(latLngs, level, skip = 0, steps = 12) {
    const size = 2 ** level;
    const lines = [];
    facesInWindow(latLngs).forEach(({ face, range }) => {
      [0, 1].forEach(k => {
        const [from, to] = range[1 - k];
        for (let n = Math.ceil(range[k][0] * size); n <= Math.floor(range[k][1] * size); n += 1) {
          if (skip && n % skip === 0) continue;
          const line = [];
          for (let step = 0; step <= steps; step += 1) {
            const along = from + (to - from) * step / steps;
            const st = k === 0 ? [n / size, along] : [along, n / size];
            line.push(xyzToLatLng(faceUVToXYZ(face, stToUV(st))));
          }
          lines.push(line);
        }
      });
    });
    return lines;
  }

  // How many cells of a level touch a window. toPoint gives the place of a position in the window, in pixels
  function countCells(latLngs, level, toPoint, width, height) {
    const size = 2 ** level;
    let count = 0;
    facesInWindow(latLngs).forEach(({ face, range }) => {
      const [first, last] = [0, 1].map(end => range.map(limits => (
        Math.max(0, Math.min(size - 1, Math.floor(limits[end] * size)))
      )));
      const column = i => {
        const points = [];
        for (let j = first[1]; j <= last[1] + 1; j += 1) {
          points.push(toPoint(xyzToLatLng(faceUVToXYZ(face, stToUV([i / size, j / size])))));
        }
        return points;
      };
      let left = column(first[0]);
      for (let i = first[0]; i <= last[0]; i += 1) {
        const right = column(i + 1);
        for (let k = 0; k + 1 < left.length; k += 1) {
          if (touches([left[k], right[k], right[k + 1], left[k + 1]], width, height)) count += 1;
        }
        left = right;
      }
    });
    return count;
  }

  // Two convex shapes are apart when a side of one of them has the whole of the other on its outer side
  function touches(quad, width, height) {
    const x = quad.map(point => point.x);
    const y = quad.map(point => point.y);
    if (Math.max(...x) <= 0 || Math.min(...x) >= width || Math.max(...y) <= 0 || Math.min(...y) >= height) return false;
    const window = [[0, 0], [width, 0], [width, height], [0, height]];
    const side = (a, b, px, py) => (b.x - a.x) * (py - a.y) - (b.y - a.y) * (px - a.x);
    return quad.every((a, k) => {
      const b = quad[(k + 1) % 4];
      const inner = Math.sign(side(a, b, quad[(k + 2) % 4].x, quad[(k + 2) % 4].y));
      return window.some(([px, py]) => side(a, b, px, py) * inner > 0);
    });
  }

  class Cell {
    constructor(face, ij, level) {
      this.face = face;
      this.ij = ij;
      this.level = level;
    }

    static fromLatLng(latLng, level) {
      const xyz = latLngToXYZ(latLng);
      const [face, uv] = xyzToFaceUV(xyz);
      return new Cell(face, stToIJ(uvToST(uv), level), level);
    }

    static fromFaceIJ(face, ij, level) {
      return new Cell(face, ij, level);
    }

    key() {
      return `F${this.face}/${this.ij[0]}/${this.ij[1]}@${this.level}`;
    }

    address() {
      return `F${this.face} - L${this.level} - ${this.ij[0]}:${this.ij[1]}`;
    }

    center() {
      const st = ijToST(this.ij, this.level, [0.5, 0.5]);
      return xyzToLatLng(faceUVToXYZ(this.face, stToUV(st)));
    }

    corners() {
      return [[0, 0], [0, 1], [1, 1], [1, 0]].map(offset => {
        const st = ijToST(this.ij, this.level, offset);
        return xyzToLatLng(faceUVToXYZ(this.face, stToUV(st)));
      });
    }

    // The place nearest to a point that lies in the cell, away from its sides by at least a share of their length
    within(latLng, share) {
      const size = 2 ** this.level;
      const st = uvToST(faceXYZToUV(this.face, latLngToXYZ(latLng))).map((value, k) => (
        (this.ij[k] + Math.max(share, Math.min(1 - share, value * size - this.ij[k]))) / size
      ));
      return xyzToLatLng(faceUVToXYZ(this.face, stToUV(st)));
    }

    // On the ground: the mean length of the two pairs of sides, in metres, and the area, in square metres
    size() {
      const [a, b, c, d] = this.corners().map(latLngToXYZ);
      const sides = [(arc(a, b) + arc(c, d)) / 2, (arc(b, c) + arc(d, a)) / 2].map(angle => angle * EARTH_RADIUS);
      return { sides, area: (triangle(a, b, c) + triangle(a, c, d)) * EARTH_RADIUS ** 2 };
    }

    boundary(segmentsPerEdge = 6) {
      const corners = [[0, 0], [0, 1], [1, 1], [1, 0]];
      const points = [];
      for (let edge = 0; edge < corners.length; edge += 1) {
        const from = corners[edge];
        const to = corners[(edge + 1) % corners.length];
        for (let step = 0; step < segmentsPerEdge; step += 1) {
          const ratio = step / segmentsPerEdge;
          const offset = [
            from[0] + (to[0] - from[0]) * ratio,
            from[1] + (to[1] - from[1]) * ratio
          ];
          const st = ijToST(this.ij, this.level, offset);
          points.push(xyzToLatLng(faceUVToXYZ(this.face, stToUV(st))));
        }
      }
      return points;
    }

    parent(level) {
      if (level > this.level || level < 0) throw new Error("Invalid parent level");
      const shift = 2 ** (this.level - level);
      return new Cell(this.face, [Math.floor(this.ij[0] / shift), Math.floor(this.ij[1] / shift)], level);
    }

    neighbors() {
      const wrap = (face, ij, level) => {
        const size = 2 ** level;
        if (ij[0] >= 0 && ij[1] >= 0 && ij[0] < size && ij[1] < size) {
          return Cell.fromFaceIJ(face, ij, level);
        }
        const st = ijToST(ij, level, [0.5, 0.5]);
        const xyz = faceUVToXYZ(face, stToUV(st));
        const [wrappedFace, uv] = xyzToFaceUV(xyz);
        return Cell.fromFaceIJ(wrappedFace, stToIJ(uvToST(uv), level), level);
      };
      const [i, j] = this.ij;
      return [
        wrap(this.face, [i - 1, j], this.level),
        wrap(this.face, [i, j - 1], this.level),
        wrap(this.face, [i + 1, j], this.level),
        wrap(this.face, [i, j + 1], this.level)
      ];
    }

    token() {
      const quads = pointToHilbertQuads(this.ij[0], this.ij[1], this.level, this.face);
      let position = 0n;
      for (const quad of quads) position = (position << 2n) | BigInt(quad);
      const trailing = 2 * (MAX_LEVEL - this.level);
      const id = (BigInt(this.face) << 61n)
        | (position << BigInt(trailing + 1))
        | (1n << BigInt(trailing));
      return id.toString(16).padStart(16, "0").replace(/0+$/, "") || "0";
    }
  }

  window.S2Grid = { Cell, MAX_LEVEL, gridLines, countCells };
})();
