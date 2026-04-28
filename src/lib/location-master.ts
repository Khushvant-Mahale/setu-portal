export type LocationFieldKind = 'district' | 'taluka' | 'village';

const DISTRICT_KEYS = new Set(['district', 'district_id', 'districtId']);
const TALUKA_KEYS = new Set(['taluka', 'taluka_id', 'talukaId', 'sub_district', 'subDistrict', 'sub_district_id']);
const VILLAGE_KEYS = new Set(['village', 'village_town', 'villageTown', 'village_id', 'villageId', 'town', 'town_id']);

export type MasterLocationOption = {
  id: string;
  lgdCode: string | null;
  nameEn: string;
  nameMr: string | null;
  pincode?: string | null;
  isUrban?: boolean | null;
};

export function getLocationFieldKind(fieldKey: string): LocationFieldKind | null {
  if (DISTRICT_KEYS.has(fieldKey)) {
    return 'district';
  }

  if (TALUKA_KEYS.has(fieldKey)) {
    return 'taluka';
  }

  if (VILLAGE_KEYS.has(fieldKey)) {
    return 'village';
  }

  return null;
}

export function isLocationFieldKey(fieldKey: string) {
  return Boolean(getLocationFieldKind(fieldKey));
}
