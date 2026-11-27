import img01FacilityIso from '../../docs/images/01-facility-isometric.png';
import img02MasterTop from '../../docs/images/02-master-layout-top.png';
import img03ExplodedFloors from '../../docs/images/03-exploded-floor-architecture.png';
import img04LevelL00 from '../../docs/images/04-level-l00-pallet.png';
import img05LevelL01 from '../../docs/images/05-level-l01-case.png';
import img06LevelL02 from '../../docs/images/06-level-l02-each.png';
import img07StructuralSteel from '../../docs/images/07-structural-steel-framework.png';
import img08AutomationEq from '../../docs/images/08-automation-equipment-racks.png';
import img09InboundZ01 from '../../docs/images/09-inbound-operations-z01.png';
import img10OutboundZ03 from '../../docs/images/10-outbound-operations-z03.png';
import img11ReserveZ04 from '../../docs/images/11-reserve-storage-z04.png';
import img12AmrHighways from '../../docs/images/12-amr-highways-navigation.png';
import img13EquipmentLab from '../../docs/images/13-equipment-lab-inspection.png';
import img14WalkStreetView from '../../docs/images/14-trident-walk-street-view.png';
import img15WalkFlyMode from '../../docs/images/15-trident-walk-fly-mode.png';
import img16OpenPlanInterior from '../../docs/images/16-open-plan-facility-interior.png';
import img17WalkMinimap from '../../docs/images/17-interactive-minimap-routing.png';
import gifOverviewDemo from '../../docs/demos/trident-facility-overview.gif';
import gifWalkDemo from '../../docs/demos/trident-walk-navigation.gif';
import { SHOWCASE_GALLERY_METADATA } from './showcaseData';
import type { ShowcaseGalleryItem } from './showcaseTypes';

const IMAGE_URL_BY_FILENAME: Readonly<Record<string, string>> = {
  '01-facility-isometric.png': img01FacilityIso,
  '02-master-layout-top.png': img02MasterTop,
  '03-exploded-floor-architecture.png': img03ExplodedFloors,
  '04-level-l00-pallet.png': img04LevelL00,
  '05-level-l01-case.png': img05LevelL01,
  '06-level-l02-each.png': img06LevelL02,
  '07-structural-steel-framework.png': img07StructuralSteel,
  '08-automation-equipment-racks.png': img08AutomationEq,
  '09-inbound-operations-z01.png': img09InboundZ01,
  '10-outbound-operations-z03.png': img10OutboundZ03,
  '11-reserve-storage-z04.png': img11ReserveZ04,
  '12-amr-highways-navigation.png': img12AmrHighways,
  '13-equipment-lab-inspection.png': img13EquipmentLab,
  '14-trident-walk-street-view.png': img14WalkStreetView,
  '15-trident-walk-fly-mode.png': img15WalkFlyMode,
  '16-open-plan-facility-interior.png': img16OpenPlanInterior,
  '17-interactive-minimap-routing.png': img17WalkMinimap,
};

export const SHOWCASE_GALLERY_ITEMS: readonly ShowcaseGalleryItem[] = SHOWCASE_GALLERY_METADATA.map(
  (meta) => ({
    ...meta,
    imageUrl: IMAGE_URL_BY_FILENAME[meta.filename] ?? img01FacilityIso,
  }),
);

export const SHOWCASE_GALLERY_BY_ID: Readonly<Record<string, ShowcaseGalleryItem>> =
  SHOWCASE_GALLERY_ITEMS.reduce<Record<string, ShowcaseGalleryItem>>((acc, item) => {
    acc[item.id] = item;
    return acc;
  }, {});

export const SHOWCASE_HERO_IMAGE: string = img01FacilityIso;
export const SHOWCASE_OVERVIEW_DEMO_GIF: string = gifOverviewDemo;
export const SHOWCASE_WALK_DEMO_GIF: string = gifWalkDemo;
