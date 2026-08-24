'use client';

import { useEffect, useState } from 'react';
import type { MasterLocationOption } from '@/lib/location-master';

type CustomerLocationFieldsProps = {
  defaultDistrict?: string | null;
  defaultTaluka?: string | null;
  defaultVillageTown?: string | null;
};

type SelectOption = {
  value: string;
  label: string;
};

function toOption(entry: MasterLocationOption): SelectOption {
  return {
    value: entry.nameEn,
    label: entry.nameMr ? `${entry.nameEn} / ${entry.nameMr}` : entry.nameEn,
  };
}

async function fetchOptions(url: string, key: 'districts' | 'talukas' | 'villages') {
  const response = await fetch(url, { credentials: 'same-origin' });
  if (!response.ok) {
    return [] as SelectOption[];
  }

  const data = (await response.json()) as Record<string, MasterLocationOption[]>;
  return (data[key] ?? []).map(toOption);
}

export function CustomerLocationFields({ defaultDistrict = '', defaultTaluka = '', defaultVillageTown = '' }: CustomerLocationFieldsProps) {
  const [district, setDistrict] = useState(defaultDistrict ?? '');
  const [taluka, setTaluka] = useState(defaultTaluka ?? '');
  const [villageTown, setVillageTown] = useState(defaultVillageTown ?? '');
  const [districts, setDistricts] = useState<SelectOption[]>([]);
  const [talukas, setTalukas] = useState<SelectOption[]>([]);
  const [villages, setVillages] = useState<SelectOption[]>([]);
  const [loadingDistricts, setLoadingDistricts] = useState(true);
  const [loadingTalukas, setLoadingTalukas] = useState(false);
  const [loadingVillages, setLoadingVillages] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoadingDistricts(true);
    fetchOptions('/api/master/districts', 'districts')
      .then((options) => {
        if (!cancelled) {
          setDistricts(options);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingDistricts(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    if (!district) {
      setTalukas([]);
      setVillages([]);
      setTaluka('');
      setVillageTown('');
      return;
    }

    setLoadingTalukas(true);
    const params = new URLSearchParams({ districtName: district });
    fetchOptions(`/api/master/talukas?${params.toString()}`, 'talukas')
      .then((options) => {
        if (!cancelled) {
          setTalukas(options);
          if (taluka && !options.some((option) => option.value === taluka)) {
            setTaluka('');
            setVillageTown('');
          }
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingTalukas(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [district, taluka]);

  useEffect(() => {
    let cancelled = false;

    if (!taluka) {
      setVillages([]);
      setVillageTown('');
      return;
    }

    setLoadingVillages(true);
    const params = new URLSearchParams({ talukaName: taluka });
    if (district) {
      params.set('districtName', district);
    }

    fetchOptions(`/api/master/villages?${params.toString()}`, 'villages')
      .then((options) => {
        if (!cancelled) {
          setVillages(options);
          if (villageTown && !options.some((option) => option.value === villageTown)) {
            setVillageTown('');
          }
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingVillages(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [district, taluka, villageTown]);

  return (
    <>
      <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-700">
        District
        <select
          name="district"
          value={district}
          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
          onChange={(event) => {
            setDistrict(event.target.value);
            setTaluka('');
            setVillageTown('');
          }}
        >
          <option value="">{loadingDistricts ? 'Loading districts...' : 'Select district'}</option>
          {districts.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-700">
        Taluka
        <select
          name="taluka"
          value={taluka}
          disabled={!district || loadingTalukas}
          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-100"
          onChange={(event) => {
            setTaluka(event.target.value);
            setVillageTown('');
          }}
        >
          <option value="">{loadingTalukas ? 'Loading talukas...' : 'Select taluka'}</option>
          {talukas.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <label className="text-xs font-bold uppercase tracking-[0.08em] text-slate-700">
        Village / Town
        <select
          name="villageTown"
          value={villageTown}
          disabled={!taluka || loadingVillages}
          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-100"
          onChange={(event) => setVillageTown(event.target.value)}
        >
          <option value="">{loadingVillages ? 'Loading villages...' : 'Select village/town'}</option>
          {villages.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}
