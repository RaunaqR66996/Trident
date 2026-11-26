import type {
  RackLabelInstanceSpec,
  RackMaterialRole,
  RackPrimitiveSpec,
  StorageRackFamily,
  StorageRackLodGeometry,
  StorageRackParams,
} from './storageRackTypes';

function box(
  role: RackMaterialRole,
  x: number,
  y: number,
  z: number,
  sx: number,
  sy: number,
  sz: number,
  rot?: readonly [number, number, number],
): RackPrimitiveSpec {
  return {
    shape: 'box',
    role,
    pos: [x, y, z],
    scale: [sx, sy, sz],
    rot,
  };
}

function cyl(
  role: RackMaterialRole,
  x: number,
  y: number,
  z: number,
  diameter: number,
  height: number,
  rot?: readonly [number, number, number],
): RackPrimitiveSpec {
  return {
    shape: 'cylinder',
    role,
    pos: [x, y, z],
    scale: [diameter, height, diameter],
    rot,
  };
}

function computeShelfElevations(
  groundClearanceFt: number,
  heightFt: number,
  shelfCount: number,
  topMarginFt: number,
): number[] {
  const count = Math.max(1, shelfCount);
  if (count === 1) {
    return [groundClearanceFt + 0.08];
  }
  const base = groundClearanceFt + 0.08;
  const top = Math.max(base + 0.6, heightFt - topMarginFt);
  const step = (top - base) / (count - 1);
  return Array.from({ length: count }, (_, i) => Number((base + i * step).toFixed(4)));
}

function addLiftReceptorInterface(
  close: RackPrimitiveSpec[],
  family: StorageRackFamily,
  widthFt: number,
  depthFt: number,
  groundClearanceFt: number,
): void {
  if (family === 'mpu') {
    // Heavy rectangular/cruciform lift receptor frame (2.50W x 3.25D ft nominal) matched to HPR-4000 dual saddle platen
    const receptorW = Math.min(2.5, Math.max(1.5, widthFt - 0.85));
    const receptorD = Math.min(3.25, Math.max(2.0, depthFt - 0.72));
    const pinOffX = receptorW * 0.348; // ±0.87 ft matches HPR-4000 ±0.868 ft saddle pins
    const pinOffZ = receptorD * 0.351; // ±1.14 ft matches HPR-4000 ±1.14 ft saddle pins
    close.push(
      box('liftPlateSteel', 0, groundClearanceFt + 0.045, 0, receptorW, 0.06, receptorD),
      box('darkSteel', 0, groundClearanceFt + 0.095, 0, receptorW * 0.92, 0.05, 0.24),
      box('darkSteel', 0, groundClearanceFt + 0.095, 0, 0.24, 0.05, receptorD * 0.92),
      cyl('safetyOrange', -pinOffX, groundClearanceFt + 0.02, -pinOffZ, 0.12, 0.035),
      cyl('safetyOrange', pinOffX, groundClearanceFt + 0.02, -pinOffZ, 0.12, 0.035),
      cyl('safetyOrange', -pinOffX, groundClearanceFt + 0.02, pinOffZ, 0.12, 0.035),
      cyl('safetyOrange', pinOffX, groundClearanceFt + 0.02, pinOffZ, 0.12, 0.035),
    );
    return;
  }

  const plateDia = Math.min(widthFt, depthFt) * 0.58;
  // Flush underside receptor flange seated at Y = groundClearanceFt + 0.04 (zero intrusion below tunnel)
  close.push(
    cyl('liftPlateSteel', 0, groundClearanceFt + 0.04, 0, plateDia, 0.06),
    box('darkSteel', 0, groundClearanceFt + 0.09, 0, plateDia * 1.15, 0.05, 0.22),
    box('darkSteel', 0, groundClearanceFt + 0.09, 0, 0.22, 0.05, plateDia * 1.15),
    cyl('safetyOrange', -plateDia * 0.36, groundClearanceFt + 0.015, -plateDia * 0.36, 0.1, 0.03),
    cyl('safetyOrange', plateDia * 0.36, groundClearanceFt + 0.015, -plateDia * 0.36, 0.1, 0.03),
    cyl('safetyOrange', -plateDia * 0.36, groundClearanceFt + 0.015, plateDia * 0.36, 0.1, 0.03),
    cyl('safetyOrange', plateDia * 0.36, groundClearanceFt + 0.015, plateDia * 0.36, 0.1, 0.03),
  );
}

/**
 * MPU: Heavy-duty pallet support platform, reinforced corner legs + gussets,
 * robot lifting receptor, corner pallet retention stops, and GMA wood pallets + wrapped loads.
 */
function buildMpuGeometry(params: StorageRackParams): StorageRackLodGeometry {
  const { widthFt: w, depthFt: d, heightFt: h, shelfCount, compartmentsPerShelf, groundClearanceFt: gc } =
    params;
  const postW = 0.24;
  const hx = w / 2 - postW / 2;
  const hz = d / 2 - postW / 2;
  const shelves = computeShelfElevations(gc, h, shelfCount, Math.min(3.4, h * 0.38));

  const far: RackPrimitiveSpec[] = [
    box('uprightBlue', 0, h / 2, 0, w * 0.94, h * 0.94, d * 0.94),
    box('safetyOrange', 0, gc + 0.12, 0, w, 0.24, d),
  ];

  const medium: RackPrimitiveSpec[] = [
    box('uprightBlue', -hx, h / 2, -hz, postW, h, postW),
    box('uprightBlue', hx, h / 2, -hz, postW, h, postW),
    box('uprightBlue', -hx, h / 2, hz, postW, h, postW),
    box('uprightBlue', hx, h / 2, hz, postW, h, postW),
    box('darkSteel', -hx, 0.08, 0, postW * 1.4, 0.16, d),
    box('darkSteel', hx, 0.08, 0, postW * 1.4, 0.16, d),
    cyl('liftPlateSteel', 0, gc + 0.04, 0, Math.min(w, d) * 0.42, 0.08),
  ];
  for (const sy of shelves) {
    medium.push(
      box('safetyOrange', 0, sy + 0.08, 0, w - 0.04, 0.16, d - 0.04),
      box('galvanizedDeck', 0, sy + 0.19, 0, w - 0.28, 0.06, d - 0.28),
    );
  }

  const close: RackPrimitiveSpec[] = [
    // 4 Reinforced uprights + floor anchor shoes
    box('uprightBlue', -hx, h / 2, -hz, postW, h, postW),
    box('uprightBlue', hx, h / 2, -hz, postW, h, postW),
    box('uprightBlue', -hx, h / 2, hz, postW, h, postW),
    box('uprightBlue', hx, h / 2, hz, postW, h, postW),
    box('darkSteel', -hx, 0.05, -hz, postW * 1.65, 0.1, postW * 1.65),
    box('darkSteel', hx, 0.05, -hz, postW * 1.65, 0.1, postW * 1.65),
    box('darkSteel', -hx, 0.05, hz, postW * 1.65, 0.1, postW * 1.65),
    box('darkSteel', hx, 0.05, hz, postW * 1.65, 0.1, postW * 1.65),
    // Twin side base skids strictly clear of under-ride AMR tunnel
    box('darkSteel', -hx, 0.12, 0, postW * 1.25, 0.14, d),
    box('darkSteel', hx, 0.12, 0, postW * 1.25, 0.14, d),
    // In-plane longitudinal side-frame knee-gussets above AMR chassis zone (zero lateral tunnel intrusion)
    box('darkSteel', -hx, gc - 0.12, -hz + 0.24, 0.12, 0.22, 0.22, [Math.PI / 4, 0, 0]),
    box('darkSteel', hx, gc - 0.12, -hz + 0.24, 0.12, 0.22, 0.22, [Math.PI / 4, 0, 0]),
    box('darkSteel', -hx, gc - 0.12, hz - 0.24, 0.12, 0.22, 0.22, [-Math.PI / 4, 0, 0]),
    box('darkSteel', hx, gc - 0.12, hz - 0.24, 0.12, 0.22, 0.22, [-Math.PI / 4, 0, 0]),
    // Top portal tie beams
    box('uprightBlue', -hx, h - 0.08, 0, postW, 0.16, d),
    box('uprightBlue', hx, h - 0.08, 0, postW, 0.16, d),
    box('uprightBlue', 0, h - 0.08, -hz, w, 0.14, postW),
    box('uprightBlue', 0, h - 0.08, hz, w, 0.14, postW),
  ];

  // Diagonal X-brace on left and right sides above ground clearance
  const braceSpanY = Math.max(0.8, h - gc - 0.5);
  const braceLen = Math.hypot(d * 0.85, braceSpanY);
  const braceAngle = Math.atan2(braceSpanY, d * 0.85);
  const braceMidY = gc + 0.25 + braceSpanY / 2;
  close.push(
    box('structuralSteel', -hx, braceMidY, 0, 0.06, 0.07, braceLen, [braceAngle, 0, 0]),
    box('structuralSteel', hx, braceMidY, 0, 0.06, 0.07, braceLen, [-braceAngle, 0, 0]),
  );

  addLiftReceptorInterface(close, 'mpu', w, d, gc);

  const inventoryFar: RackPrimitiveSpec[] = [];
  const inventoryMedium: RackPrimitiveSpec[] = [];
  const inventoryClose: RackPrimitiveSpec[] = [];
  const labelsClose: RackLabelInstanceSpec[] = [];

  // Far inventory envelope
  const topSpan = Math.max(1.2, h - gc - 0.3);
  inventoryFar.push(
    box('stretchWrap', 0, gc + 0.22 + topSpan * 0.45, 0, w * 0.84, topSpan * 0.86, d * 0.84),
  );

  const clearW = w - postW * 2 - 0.12;
  const clearD = d - 0.24;
  const slotW = clearW / Math.max(1, compartmentsPerShelf);

  shelves.forEach((sy, sIdx) => {
    const nextSy = sIdx < shelves.length - 1 ? shelves[sIdx + 1] : h + 0.4;
    const availH = Math.max(1.0, nextSy - sy - 0.35);

    // Heavy pallet deck platform + cross support stringers + 4 corner L-stop retention brackets
    close.push(
      box('safetyOrange', 0, sy + 0.09, -hz, w - 0.04, 0.18, 0.14),
      box('safetyOrange', 0, sy + 0.09, hz, w - 0.04, 0.18, 0.14),
      box('safetyOrange', -hx, sy + 0.09, 0, 0.14, 0.18, d - 0.04),
      box('safetyOrange', hx, sy + 0.09, 0, 0.14, 0.18, d - 0.04),
      box('structuralSteel', -clearW * 0.24, sy + 0.09, 0, 0.1, 0.14, clearD),
      box('structuralSteel', clearW * 0.24, sy + 0.09, 0, 0.1, 0.14, clearD),
      box('galvanizedDeck', 0, sy + 0.19, 0, clearW, 0.05, clearD),
      // 4 raised pallet retention corner L-stops + front/rear safety stop lips
      box('safetyOrange', -clearW * 0.46, sy + 0.28, -clearD * 0.46, 0.2, 0.16, 0.12),
      box('safetyOrange', clearW * 0.46, sy + 0.28, -clearD * 0.46, 0.2, 0.16, 0.12),
      box('safetyOrange', -clearW * 0.46, sy + 0.28, clearD * 0.46, 0.2, 0.16, 0.12),
      box('safetyOrange', clearW * 0.46, sy + 0.28, clearD * 0.46, 0.2, 0.16, 0.12),
      box('safetyOrange', 0, sy + 0.25, hz - 0.05, clearW * 0.45, 0.1, 0.06),
      box('safetyOrange', 0, sy + 0.25, -hz + 0.05, clearW * 0.45, 0.1, 0.06),
    );

    // Medium inventory mass
    inventoryMedium.push(
      box('palletWood', 0, sy + 0.34, 0, clearW * 0.9, 0.24, clearD * 0.9),
      box(
        'stretchWrap',
        0,
        sy + 0.46 + availH * 0.36,
        0,
        clearW * 0.86,
        availH * 0.72,
        clearD * 0.86,
      ),
    );

    const rowLetter = String.fromCharCode(65 + sIdx);
    for (let c = 0; c < compartmentsPerShelf; c++) {
      const cx = -clearW / 2 + (c + 0.5) * slotW;
      const palW = Math.min(slotW * 0.9, clearW * 0.88);
      const palD = clearD * 0.88;
      const palBaseY = sy + 0.215;

      // GMA wooden pallet (bottom boards + 3 stringers + top deck) + wrapped cargo stack + straps
      inventoryClose.push(
        box('palletWood', cx, palBaseY + 0.03, 0, palW, 0.06, palD),
        box('palletWood', cx - palW * 0.4, palBaseY + 0.14, 0, 0.14, 0.16, palD),
        box('palletWood', cx, palBaseY + 0.14, 0, 0.14, 0.16, palD),
        box('palletWood', cx + palW * 0.4, palBaseY + 0.14, 0, 0.14, 0.16, palD),
        box('palletWood', cx, palBaseY + 0.25, 0, palW, 0.06, palD),
        // Wrapped palletized carton load
        box(
          'stretchWrap',
          cx,
          palBaseY + 0.28 + availH * 0.36,
          0,
          palW * 0.92,
          availH * 0.7,
          palD * 0.92,
        ),
        // Tension straps
        box(
          'darkSteel',
          cx - palW * 0.22,
          palBaseY + 0.28 + availH * 0.36,
          0,
          0.05,
          availH * 0.72,
          palD * 0.93,
        ),
        box(
          'darkSteel',
          cx + palW * 0.22,
          palBaseY + 0.28 + availH * 0.36,
          0,
          0.05,
          availH * 0.72,
          palD * 0.93,
        ),
      );

      labelsClose.push({
        code: `${rowLetter}${c + 1}`,
        pos: [cx, sy + 0.09, hz + 0.08],
        scale: [0.34, 0.17],
        rotY: 0,
      });
    }
  });

  return { far, medium, close, inventoryFar, inventoryMedium, inventoryClose, labelsClose };
}

/**
 * MCU: Multi-level case storage shelves, structural uprights, horizontal support beams,
 * compartment dividers, corrugated cases, and robot lifting interface.
 */
function buildMcuGeometry(params: StorageRackParams): StorageRackLodGeometry {
  const { widthFt: w, depthFt: d, heightFt: h, shelfCount, compartmentsPerShelf, groundClearanceFt: gc } =
    params;
  const postW = 0.18;
  const hx = w / 2 - postW / 2;
  const hz = d / 2 - postW / 2;
  const shelves = computeShelfElevations(gc, h, shelfCount, Math.max(1.15, (h - gc) / (shelfCount + 0.6)));

  const far: RackPrimitiveSpec[] = [
    box('uprightBlue', 0, h / 2, 0, w * 0.93, h * 0.95, d * 0.93),
    box('safetyOrange', 0, gc + 0.08, 0, w, 0.16, d),
  ];

  const medium: RackPrimitiveSpec[] = [
    box('uprightBlue', -hx, h / 2, -hz, postW, h, postW),
    box('uprightBlue', hx, h / 2, -hz, postW, h, postW),
    box('uprightBlue', -hx, h / 2, hz, postW, h, postW),
    box('uprightBlue', hx, h / 2, hz, postW, h, postW),
    box('darkSteel', -hx, 0.08, 0, postW * 1.35, 0.16, d),
    box('darkSteel', hx, 0.08, 0, postW * 1.35, 0.16, d),
    cyl('liftPlateSteel', 0, gc + 0.03, 0, Math.min(w, d) * 0.4, 0.06),
  ];
  for (const sy of shelves) {
    medium.push(
      box('safetyOrange', 0, sy, 0, w - 0.04, 0.1, d - 0.04),
      box('galvanizedDeck', 0, sy + 0.07, 0, w - 0.24, 0.04, d - 0.24),
    );
  }

  const close: RackPrimitiveSpec[] = [
    // 4 corner uprights + base shoes + side skids
    box('uprightBlue', -hx, h / 2, -hz, postW, h, postW),
    box('uprightBlue', hx, h / 2, -hz, postW, h, postW),
    box('uprightBlue', -hx, h / 2, hz, postW, h, postW),
    box('uprightBlue', hx, h / 2, hz, postW, h, postW),
    box('darkSteel', -hx, 0.06, 0, postW * 1.4, 0.12, d),
    box('darkSteel', hx, 0.06, 0, postW * 1.4, 0.12, d),
    // Top perimeter tie beams
    box('uprightBlue', -hx, h - 0.06, 0, postW, 0.12, d),
    box('uprightBlue', hx, h - 0.06, 0, postW, 0.12, d),
    box('uprightBlue', 0, h - 0.06, -hz, w, 0.12, postW),
    box('uprightBlue', 0, h - 0.06, hz, w, 0.12, postW),
  ];

  const braceSpanY = Math.max(0.8, h - gc - 0.4);
  const braceLen = Math.hypot(d * 0.85, braceSpanY);
  const braceAngle = Math.atan2(braceSpanY, d * 0.85);
  const braceMidY = gc + 0.2 + braceSpanY / 2;
  close.push(
    box('structuralSteel', -hx, braceMidY, 0, 0.05, 0.06, braceLen, [braceAngle, 0, 0]),
    box('structuralSteel', hx, braceMidY, 0, 0.05, 0.06, braceLen, [-braceAngle, 0, 0]),
  );

  addLiftReceptorInterface(close, 'mcu', w, d, gc);

  const inventoryFar: RackPrimitiveSpec[] = [
    box('corrugatedCase', 0, gc + 0.18 + (h - gc - 0.4) * 0.45, 0, w * 0.82, (h - gc - 0.4) * 0.86, d * 0.82),
  ];
  const inventoryMedium: RackPrimitiveSpec[] = [];
  const inventoryClose: RackPrimitiveSpec[] = [];
  const labelsClose: RackLabelInstanceSpec[] = [];

  const clearW = w - postW * 2 - 0.1;
  const clearD = d - 0.2;
  const slotW = clearW / Math.max(1, compartmentsPerShelf);

  shelves.forEach((sy, sIdx) => {
    const nextSy = sIdx < shelves.length - 1 ? shelves[sIdx + 1] : h - 0.12;
    const availH = Math.max(0.45, nextSy - sy - 0.18);

    // Front/rear horizontal support beams + side channels + galvanized shelf tray + front retainer lip
    close.push(
      box('safetyOrange', 0, sy, -hz, w - 0.04, 0.12, 0.09),
      box('safetyOrange', 0, sy, hz, w - 0.04, 0.12, 0.09),
      box('uprightBlue', -hx, sy, 0, 0.09, 0.12, d - 0.04),
      box('uprightBlue', hx, sy, 0, 0.09, 0.12, d - 0.04),
      box('galvanizedDeck', 0, sy + 0.075, 0, clearW, 0.04, clearD),
      box('structuralSteel', 0, sy + 0.12, hz - 0.04, clearW, 0.06, 0.04),
      box('structuralSteel', 0, sy + 0.12, -hz + 0.04, clearW, 0.06, 0.04),
    );

    // Compartment dividers
    for (let div = 1; div < compartmentsPerShelf; div++) {
      const dx = -clearW / 2 + div * slotW;
      close.push(
        box('structuralSteel', dx, sy + 0.09 + availH * 0.45, 0, 0.04, availH * 0.9, clearD * 0.92),
      );
    }

    inventoryMedium.push(
      box('corrugatedCase', 0, sy + 0.1 + availH * 0.38, 0, clearW * 0.9, availH * 0.74, clearD * 0.88),
    );

    const rowLetter = String.fromCharCode(65 + sIdx);
    for (let c = 0; c < compartmentsPerShelf; c++) {
      const cx = -clearW / 2 + (c + 0.5) * slotW;
      const caseW = slotW * 0.82;
      const caseH = Math.min(0.68, availH * 0.4);
      const caseD = clearD * 0.41;

      // 2x2 corrugated cases per compartment
      for (const zOff of [-clearD * 0.23, clearD * 0.23]) {
        inventoryClose.push(
          box('corrugatedCase', cx, sy + 0.095 + caseH / 2, zOff, caseW, caseH, caseD),
          box('darkSteel', cx, sy + 0.095 + caseH + 0.005, zOff, caseW * 0.96, 0.015, 0.06),
        );
        if (availH > caseH * 2.1) {
          inventoryClose.push(
            box('corrugatedCase', cx, sy + 0.095 + caseH * 1.52, zOff, caseW * 0.94, caseH * 0.92, caseD * 0.94),
          );
        }
      }

      labelsClose.push({
        code: `${rowLetter}${c + 1}`,
        pos: [cx, sy, hz + 0.055],
        scale: [0.3, 0.15],
        rotY: 0,
      });
    }
  });

  return { far, medium, close, inventoryFar, inventoryMedium, inventoryClose, labelsClose };
}

/**
 * MSU: Multi-level each-item shelves, configurable compartment dividers,
 * color-coded pick bins, shelf address labels, and robot lifting interface.
 */
function buildMsuGeometry(params: StorageRackParams): StorageRackLodGeometry {
  const { widthFt: w, depthFt: d, heightFt: h, shelfCount, compartmentsPerShelf, groundClearanceFt: gc } =
    params;
  const postW = 0.14;
  const hx = w / 2 - postW / 2;
  const hz = d / 2 - postW / 2;
  const shelves = computeShelfElevations(gc, h, shelfCount, Math.max(0.8, (h - gc) / (shelfCount + 0.8)));

  const far: RackPrimitiveSpec[] = [
    box('uprightBlue', 0, h / 2, 0, w * 0.92, h * 0.95, d * 0.92),
    box('safetyOrange', 0, gc + 0.06, 0, w, 0.12, d),
  ];

  const medium: RackPrimitiveSpec[] = [
    box('uprightBlue', -hx, h / 2, -hz, postW, h, postW),
    box('uprightBlue', hx, h / 2, -hz, postW, h, postW),
    box('uprightBlue', -hx, h / 2, hz, postW, h, postW),
    box('uprightBlue', hx, h / 2, hz, postW, h, postW),
    box('darkSteel', -hx, 0.06, 0, postW * 1.35, 0.12, d),
    box('darkSteel', hx, 0.06, 0, postW * 1.35, 0.12, d),
    cyl('liftPlateSteel', 0, gc + 0.025, 0, Math.min(w, d) * 0.4, 0.05),
  ];
  for (const sy of shelves) {
    medium.push(box('galvanizedDeck', 0, sy, 0, w - 0.06, 0.06, d - 0.06));
  }

  const close: RackPrimitiveSpec[] = [
    box('uprightBlue', -hx, h / 2, -hz, postW, h, postW),
    box('uprightBlue', hx, h / 2, -hz, postW, h, postW),
    box('uprightBlue', -hx, h / 2, hz, postW, h, postW),
    box('uprightBlue', hx, h / 2, hz, postW, h, postW),
    box('darkSteel', -hx, 0.06, 0, postW * 1.35, 0.12, d),
    box('darkSteel', hx, 0.06, 0, postW * 1.35, 0.12, d),
    // Base tie rails clear of robot tunnel & top crown tie frame
    box('uprightBlue', -hx, gc + 0.04, 0, 0.1, 0.1, d),
    box('uprightBlue', hx, gc + 0.04, 0, 0.1, 0.1, d),
    box('uprightBlue', 0, h - 0.05, -hz, w, 0.1, postW),
    box('uprightBlue', 0, h - 0.05, hz, w, 0.1, postW),
    box('uprightBlue', -hx, h - 0.05, 0, postW, 0.1, d),
    box('uprightBlue', hx, h - 0.05, 0, postW, 0.1, d),
    // Side vertical wire retainer rods
    cyl('structuralSteel', -hx, (h + gc) / 2, 0, 0.04, h - gc - 0.2),
    cyl('structuralSteel', hx, (h + gc) / 2, 0, 0.04, h - gc - 0.2),
  ];

  addLiftReceptorInterface(close, 'msu', w, d, gc);

  const inventoryFar: RackPrimitiveSpec[] = [
    box('binBlue', 0, gc + 0.14 + (h - gc - 0.3) * 0.45, 0, w * 0.82, (h - gc - 0.3) * 0.86, d * 0.82),
  ];
  const inventoryMedium: RackPrimitiveSpec[] = [];
  const inventoryClose: RackPrimitiveSpec[] = [];
  const labelsClose: RackLabelInstanceSpec[] = [];

  const clearW = w - postW * 2 - 0.08;
  const clearD = d - 0.16;
  const slotW = clearW / Math.max(1, compartmentsPerShelf);
  const binRoles: readonly RackMaterialRole[] = ['binBlue', 'binTeal', 'binAmber'];

  shelves.forEach((sy, sIdx) => {
    const nextSy = sIdx < shelves.length - 1 ? shelves[sIdx + 1] : h - 0.1;
    const availH = Math.max(0.35, nextSy - sy - 0.12);

    // Steel shelf tray + front/rear safety lip bars
    close.push(
      box('safetyOrange', 0, sy, -hz, w - 0.04, 0.09, 0.07),
      box('safetyOrange', 0, sy, hz, w - 0.04, 0.09, 0.07),
      box('galvanizedDeck', 0, sy + 0.04, 0, clearW, 0.035, clearD),
      box('structuralSteel', 0, sy + 0.08, hz - 0.03, clearW, 0.04, 0.03),
      box('structuralSteel', 0, sy + 0.08, -hz + 0.03, clearW, 0.04, 0.03),
    );

    // Configurable compartment dividers
    for (let div = 1; div < compartmentsPerShelf; div++) {
      const dx = -clearW / 2 + div * slotW;
      close.push(
        box('structuralSteel', dx, sy + 0.055 + availH * 0.46, 0, 0.03, availH * 0.9, clearD * 0.94),
      );
    }

    inventoryMedium.push(
      box(
        binRoles[sIdx % binRoles.length],
        0,
        sy + 0.06 + availH * 0.38,
        0,
        clearW * 0.9,
        availH * 0.72,
        clearD * 0.86,
      ),
    );

    const rowLetter = String.fromCharCode(65 + sIdx);
    for (let c = 0; c < compartmentsPerShelf; c++) {
      const cx = -clearW / 2 + (c + 0.5) * slotW;
      const binW = slotW * 0.84;
      const binH = Math.min(0.62, availH * 0.78);
      const binD = clearD * 0.43;
      const role = binRoles[(sIdx + c) % binRoles.length];

      // Front & back small-inventory pick bins + front label holder notch
      for (const zOff of [-clearD * 0.23, clearD * 0.23]) {
        inventoryClose.push(
          box(role, cx, sy + 0.058 + binH / 2, zOff, binW, binH, binD),
          box('darkSteel', cx, sy + 0.058 + binH * 0.82, zOff, binW * 0.84, 0.03, binD * 0.84),
        );
      }

      labelsClose.push({
        code: `${rowLetter}${c + 1}`,
        pos: [cx, sy, hz + 0.042],
        scale: [Math.min(0.28, slotW * 0.72), 0.14],
        rotY: 0,
      });
    }
  });

  return { far, medium, close, inventoryFar, inventoryMedium, inventoryClose, labelsClose };
}

export function buildStorageRackLodGeometry(
  family: StorageRackFamily,
  params: StorageRackParams,
): StorageRackLodGeometry {
  switch (family) {
    case 'mpu':
      return buildMpuGeometry(params);
    case 'mcu':
      return buildMcuGeometry(params);
    case 'msu':
      return buildMsuGeometry(params);
  }
}
