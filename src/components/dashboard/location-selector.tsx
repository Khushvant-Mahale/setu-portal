'use client';

import { useState, useEffect } from 'react';

type District = {
  id: string;
  nameEn: string;
  nameMr: string | null;
};

type Taluka = {
  id: string;
  nameEn: string;
  nameMr: string | null;
};

type Village = {
  id: string;
  nameEn: string;
  nameMr: string | null;
};

interface LocationSelectorProps {
  districts: District[];
  defaultDistrict?: string;
  defaultTaluka?: string;
  defaultVillageTown?: string;
}

export function LocationSelector({
  districts,
  defaultDistrict = '',
  defaultTaluka = '',
  defaultVillageTown = '',
}: LocationSelectorProps) {
  const [selectedDistrict, setSelectedDistrict] = useState(defaultDistrict);
  const [selectedTaluka, setSelectedTaluka] = useState(defaultTaluka);
  const [selectedVillage, setSelectedVillage] = useState(defaultVillageTown);

  const [talukas, setTalukas] = useState<Taluka[]>([]);
  const [villages, setVillages] = useState<Village[]>([]);

  const [loadingTalukas, setLoadingTalukas] = useState(false);
  const [loadingVillages, setLoadingVillages] = useState(false);

  // Fetch Talukas when District changes
  useEffect(() => {
    if (!selectedDistrict) {
      setTalukas([]);
      setSelectedTaluka('');
      setVillages([]);
      setSelectedVillage('');
      return;
    }

    async function fetchTalukas() {
      setLoadingTalukas(true);
      try {
        const res = await fetch(`/api/master/talukas?districtName=${encodeURIComponent(selectedDistrict)}`);
        const data = await res.json();
        setTalukas(data.talukas || []);
      } catch (err) {
        console.error('Failed to fetch talukas:', err);
      } finally {
        setLoadingTalukas(false);
      }
    }

    fetchTalukas();
  }, [selectedDistrict]);

  // Fetch Villages when Taluka changes
  useEffect(() => {
    if (!selectedTaluka) {
      setVillages([]);
      setSelectedVillage('');
      return;
    }

    async function fetchVillages() {
      setLoadingVillages(true);
      try {
        const res = await fetch(`/api/master/villages?talukaName=${encodeURIComponent(selectedTaluka)}&districtName=${encodeURIComponent(selectedDistrict)}`);
        const data = await res.json();
        setVillages(data.villages || []);
      } catch (err) {
        console.error('Failed to fetch villages:', err);
      } finally {
        setLoadingVillages(false);
      }
    }

    fetchVillages();
  }, [selectedTaluka, selectedDistrict]);

  return (
    <div className="grid gap-5 sm:grid-cols-3">
      {/* District Select */}
      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
        <span className="mb-1.5 block">District / जिल्हा <span className="text-rose-500">*</span></span>
        <select
          name="district"
          required
          value={selectedDistrict}
          onChange={(e) => {
            setSelectedDistrict(e.target.value);
            setSelectedTaluka('');
            setSelectedVillage('');
          }}
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
        >
          <option value="">Select district</option>
          {districts.map((d) => (
            <option key={d.id} value={d.nameEn}>
              {d.nameEn} {d.nameMr ? `/ ${d.nameMr}` : ''}
            </option>
          ))}
        </select>
      </label>

      {/* Taluka Input or Select */}
      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
        <span className="mb-1.5 block">Taluka / तालुका <span className="text-rose-500">*</span></span>
        {loadingTalukas ? (
          <div className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-500">
            Loading talukas...
          </div>
        ) : talukas.length > 0 ? (
          <select
            name="taluka"
            required
            value={selectedTaluka}
            onChange={(e) => {
              setSelectedTaluka(e.target.value);
              setSelectedVillage('');
            }}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          >
            <option value="">Select taluka</option>
            {talukas.map((t) => (
              <option key={t.id} value={t.nameEn}>
                {t.nameEn} {t.nameMr ? `/ ${t.nameMr}` : ''}
              </option>
            ))}
          </select>
        ) : (
          <input
            name="taluka"
            type="text"
            required
            value={selectedTaluka}
            onChange={(e) => setSelectedTaluka(e.target.value)}
            placeholder="Enter taluka name"
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          />
        )}
      </label>

      {/* Village Input or Select */}
      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
        <span className="mb-1.5 block">Village / City / गाव <span className="text-rose-500">*</span></span>
        {loadingVillages ? (
          <div className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-500">
            Loading villages...
          </div>
        ) : villages.length > 0 ? (
          <select
            name="villageTown"
            required
            value={selectedVillage}
            onChange={(e) => setSelectedVillage(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          >
            <option value="">Select village</option>
            {villages.map((v) => (
              <option key={v.id} value={v.nameEn}>
                {v.nameEn} {v.nameMr ? `/ ${v.nameMr}` : ''}
              </option>
            ))}
          </select>
        ) : (
          <input
            name="villageTown"
            type="text"
            required
            value={selectedVillage}
            onChange={(e) => setSelectedVillage(e.target.value)}
            placeholder="Enter village or city"
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
          />
        )}
      </label>
    </div>
  );
}
