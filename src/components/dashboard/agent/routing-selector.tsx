"use client";

import { useState, useRef, useCallback, useEffect } from "react";

type User = {
  id: string;
  name: string;
  phone: string | null;
  district: string | null;
  taluka: string | null;
  villageTown: string | null;
  role: string;
};

type SelectOption = {
  value: string;
  label: string;
};

type LocationScope = "DISTRICT" | "TALUKA" | "VILLAGE";

type RoutingSelectorProps = {
  availableDistricts: string[];
  defaultDistrictValue: string;
};

export function RoutingSelector({ availableDistricts, defaultDistrictValue }: RoutingSelectorProps) {
  const [mode, setMode] = useState<"POOL" | "DIRECT" | "INVITE">("POOL");
  const [scope, setScope] = useState<LocationScope>("DISTRICT");

  // Location states
  const [selectedDistrict, setSelectedDistrict] = useState(defaultDistrictValue || (availableDistricts[0] ?? ""));
  const [selectedTaluka, setSelectedTaluka] = useState("");
  const [selectedVillage, setSelectedVillage] = useState("");

  // Location dropdown data
  const [talukaOptions, setTalukaOptions] = useState<SelectOption[]>([]);
  const [villageOptions, setVillageOptions] = useState<SelectOption[]>([]);
  const [loadingTalukas, setLoadingTalukas] = useState(false);
  const [loadingVillages, setLoadingVillages] = useState(false);

  // Active operator count in Pool area
  const [operatorCount, setOperatorCount] = useState<number | null>(null);
  const [loadingCount, setLoadingCount] = useState(false);

  // Direct Search states
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Fetch Talukas when District changes (if scope is TALUKA or VILLAGE)
  useEffect(() => {
    if (!selectedDistrict || (scope !== "TALUKA" && scope !== "VILLAGE")) {
      setTalukaOptions([]);
      setSelectedTaluka("");
      return;
    }
    setLoadingTalukas(true);
    fetch(`/api/master/talukas?districtName=${encodeURIComponent(selectedDistrict)}`)
      .then((res) => res.json())
      .then((data) => {
        const options: SelectOption[] = (data.talukas ?? []).map((t: { nameEn: string; nameMr?: string }) => ({
          value: t.nameEn,
          label: t.nameMr ? `${t.nameEn} / ${t.nameMr}` : t.nameEn,
        }));
        setTalukaOptions(options);
        if (options.length > 0 && !options.some((o) => o.value === selectedTaluka)) {
          setSelectedTaluka(options[0].value);
        }
      })
      .catch(() => setTalukaOptions([]))
      .finally(() => setLoadingTalukas(false));
  }, [selectedDistrict, scope]);

  // Fetch Villages when District or Taluka changes (if scope is VILLAGE)
  useEffect(() => {
    if (!selectedDistrict || !selectedTaluka || scope !== "VILLAGE") {
      setVillageOptions([]);
      setSelectedVillage("");
      return;
    }
    setLoadingVillages(true);
    fetch(`/api/master/villages?districtName=${encodeURIComponent(selectedDistrict)}&talukaName=${encodeURIComponent(selectedTaluka)}`)
      .then((res) => res.json())
      .then((data) => {
        const options: SelectOption[] = (data.villages ?? []).map((v: { nameEn: string; nameMr?: string }) => ({
          value: v.nameEn,
          label: v.nameMr ? `${v.nameEn} / ${v.nameMr}` : v.nameEn,
        }));
        setVillageOptions(options);
        if (options.length > 0 && !options.some((o) => o.value === selectedVillage)) {
          setSelectedVillage(options[0].value);
        }
      })
      .catch(() => setVillageOptions([]))
      .finally(() => setLoadingVillages(false));
  }, [selectedDistrict, selectedTaluka, scope]);

  // Fetch active operator count for Pool mode
  useEffect(() => {
    if (mode !== "POOL" || !selectedDistrict) {
      setOperatorCount(null);
      return;
    }
    setLoadingCount(true);
    const params = new URLSearchParams();
    params.set("district", selectedDistrict);
    if (scope === "TALUKA" || scope === "VILLAGE") {
      if (selectedTaluka) params.set("taluka", selectedTaluka);
    }
    if (scope === "VILLAGE") {
      if (selectedVillage) params.set("village", selectedVillage);
    }

    fetch(`/api/operators/count?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => setOperatorCount(typeof data.count === "number" ? data.count : 0))
      .catch(() => setOperatorCount(0))
      .finally(() => setLoadingCount(false));
  }, [mode, scope, selectedDistrict, selectedTaluka, selectedVillage]);

  // Operator search for DIRECT mode
  const search = useCallback(async (q: string) => {
    if (q.length < 2) {
      setResults([]);
      return;
    }
    setLoadingSearch(true);
    try {
      const res = await fetch(`/api/users/search?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      setResults(data.users ?? []);
    } catch {
      setResults([]);
    } finally {
      setLoadingSearch(false);
    }
  }, []);

  const handleQueryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    setQuery(v);
    setSelectedUser(null);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(v), 300);
  };

  const selectUser = (u: User) => {
    setSelectedUser(u);
    setQuery(u.name);
    setResults([]);
  };

  return (
    <section className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-4 space-y-4">
      <div>
        <p className="mb-1 text-xs font-semibold uppercase tracking-[0.08em] text-indigo-800">
          Route Application
        </p>
        <p className="text-[11px] text-slate-500">
          Choose how this application should be routed after submission.
        </p>
      </div>

      {/* Hidden fields sent with form */}
      <input type="hidden" name="routingMode" value={mode} />
      <input type="hidden" name="processingScope" value={scope} />
      <input type="hidden" name="processingDistrict" value={selectedDistrict} />
      {scope !== "DISTRICT" && <input type="hidden" name="processingTaluka" value={selectedTaluka} />}
      {scope === "VILLAGE" && <input type="hidden" name="processingVillage" value={selectedVillage} />}
      {mode === "DIRECT" && selectedUser && (
        <input type="hidden" name="targetProcessorId" value={selectedUser.id} />
      )}

      {/* Mode selector */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {(["POOL", "DIRECT", "INVITE"] as const).map((m) => {
          const labels: Record<typeof m, { icon: string; title: string; desc: string }> = {
            POOL: {
              icon: "🏊",
              title: "Send to Pool",
              desc: "Route to unassigned pool by location",
            },
            DIRECT: {
              icon: "👤",
              title: "Direct to Account",
              desc: "Route straight to a specific operator",
            },
            INVITE: {
              icon: "🔗",
              title: "Send via Link",
              desc: "Share a link — no account needed to receive",
            },
          };
          const l = labels[m];
          const selected = mode === m;
          return (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setSelectedUser(null);
                setQuery("");
                setResults([]);
              }}
              className={`rounded-xl border p-3 text-left text-sm transition ${
                selected
                  ? "border-indigo-500 bg-indigo-600 text-white shadow-md"
                  : "border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50"
              }`}
            >
              <span className="mb-1 block text-xl">{l.icon}</span>
              <span className="block font-semibold">{l.title}</span>
              <span className={`block text-[11px] ${selected ? "text-indigo-100" : "text-slate-500"}`}>
                {l.desc}
              </span>
            </button>
          );
        })}
      </div>

      {/* POOL MODE: Target Processing Location (ONLY shown in Send to Pool) */}
      {mode === "POOL" && (
        <div className="rounded-xl border border-indigo-100 bg-white p-4 shadow-sm space-y-4">
          <div className="border-b border-slate-100 pb-2">
            <span className="text-xs font-bold uppercase tracking-[0.08em] text-blue-900">
              Target Processing Location / अर्ज प्रक्रिया जागा <span className="text-red-600">*</span>
            </span>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Select the target area scope to route this application to available operators in the unassigned pool.
            </p>
          </div>

          {/* Scope Level Selector — Prominent dedicated row below header */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">
              Select Location Scope / पूलमधील स्थान पातळी निवडा:
            </label>
            <div className="flex flex-wrap gap-2 rounded-xl bg-slate-100/90 p-1.5 text-xs font-medium border border-slate-200">
              {(["DISTRICT", "TALUKA", "VILLAGE"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setScope(s)}
                  className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs transition ${
                    scope === s
                      ? "bg-indigo-600 text-white font-bold shadow-md ring-2 ring-indigo-300"
                      : "bg-white text-slate-700 font-semibold hover:bg-slate-50 hover:text-indigo-600 shadow-sm"
                  }`}
                >
                  <span>{s === "DISTRICT" ? "🏛️" : s === "TALUKA" ? "🏢" : "🏡"}</span>
                  <span>
                    {s === "DISTRICT"
                      ? "District Level / जिल्हा स्तर"
                      : s === "TALUKA"
                      ? "Taluka Level / तालुका स्तर"
                      : "Village & Town Level / गाव स्तर"}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {/* District Select */}
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-slate-600">District / जिल्हा *</label>
              <select
                value={selectedDistrict}
                onChange={(e) => setSelectedDistrict(e.target.value)}
                className="w-full rounded-lg border border-blue-300 bg-blue-50/60 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 font-medium"
              >
                {availableDistricts.map((dist) => (
                  <option key={dist} value={dist}>
                    {dist}
                  </option>
                ))}
              </select>
            </div>

            {/* Taluka Select (shown for TALUKA or VILLAGE scope) */}
            {(scope === "TALUKA" || scope === "VILLAGE") && (
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">Taluka / तालुका *</label>
                <select
                  value={selectedTaluka}
                  onChange={(e) => setSelectedTaluka(e.target.value)}
                  disabled={loadingTalukas || talukaOptions.length === 0}
                  className="w-full rounded-lg border border-blue-300 bg-blue-50/60 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 font-medium disabled:opacity-50"
                >
                  {loadingTalukas ? (
                    <option>Loading talukas…</option>
                  ) : talukaOptions.length === 0 ? (
                    <option value="">No talukas found</option>
                  ) : (
                    talukaOptions.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))
                  )}
                </select>
              </div>
            )}

            {/* Village Select/Input (shown for VILLAGE scope) */}
            {scope === "VILLAGE" && (
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-slate-600">Village or Town / गाव *</label>
                {villageOptions.length > 0 ? (
                  <select
                    value={selectedVillage}
                    onChange={(e) => setSelectedVillage(e.target.value)}
                    disabled={loadingVillages}
                    className="w-full rounded-lg border border-blue-300 bg-blue-50/60 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 font-medium disabled:opacity-50"
                  >
                    {loadingVillages ? (
                      <option>Loading villages…</option>
                    ) : (
                      villageOptions.map((v) => (
                        <option key={v.value} value={v.value}>
                          {v.label}
                        </option>
                      ))
                    )}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={selectedVillage}
                    onChange={(e) => setSelectedVillage(e.target.value)}
                    placeholder="Enter village / town name"
                    className="w-full rounded-lg border border-blue-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600"
                  />
                )}
              </div>
            )}
          </div>

          {/* Real-time Operator Availability Count Badge */}
          <div className="flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50/80 px-3.5 py-2.5 text-xs text-blue-900">
            <div className="flex items-center gap-2">
              <span className="text-base">👥</span>
              <span>
                <strong>Active Operators Available:</strong>{" "}
                {loadingCount ? (
                  <span className="text-slate-400">Counting…</span>
                ) : (
                  <span className="font-bold text-blue-700">{operatorCount ?? 0} operator(s)</span>
                )}
              </span>
            </div>
            <span className="text-[11px] text-blue-600 font-medium">
              In {[selectedDistrict, scope !== "DISTRICT" ? selectedTaluka : null, scope === "VILLAGE" ? selectedVillage : null].filter(Boolean).join(" · ")}
            </span>
          </div>
        </div>
      )}

      {/* DIRECT MODE: operator search */}
      {mode === "DIRECT" && (
        <div className="relative rounded-xl border border-indigo-100 bg-white p-3.5 shadow-sm">
          <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-indigo-700">
            Search Operator <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={query}
            onChange={handleQueryChange}
            placeholder="Search by name, phone, district, village..."
            className="w-full rounded-lg border border-indigo-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            autoComplete="off"
          />
          {loadingSearch && (
            <p className="mt-1 text-[11px] text-slate-400">Searching…</p>
          )}

          {/* Results list with matching count header */}
          {results.length > 0 && (
            <div className="absolute z-50 left-0 right-0 mt-1 max-h-60 overflow-auto rounded-xl border border-slate-200 bg-white shadow-xl">
              <div className="border-b border-slate-100 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-600 flex justify-between">
                <span>Matching Operators</span>
                <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-indigo-700">{results.length} found</span>
              </div>
              <ul className="divide-y divide-slate-100">
                {results.map((u) => (
                  <li key={u.id}>
                    <button
                      type="button"
                      onClick={() => selectUser(u)}
                      className="w-full px-4 py-2.5 text-left text-sm hover:bg-indigo-50 transition"
                    >
                      <span className="block font-semibold text-slate-900">{u.name}</span>
                      <span className="block text-[11px] text-slate-500">
                        {[u.phone, u.district, u.taluka, u.villageTown].filter(Boolean).join(" · ")}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {selectedUser && (
            <div className="mt-2 flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">
              <span>✅</span>
              <span>
                <span className="font-semibold">{selectedUser.name}</span>
                {selectedUser.district ? ` · ${selectedUser.district}` : ""}
                {selectedUser.phone ? ` · ${selectedUser.phone}` : ""}
              </span>
              <button
                type="button"
                onClick={() => { setSelectedUser(null); setQuery(""); }}
                className="ml-auto text-xs text-green-600 underline"
              >
                Change
              </button>
            </div>
          )}
          {!selectedUser && query.length >= 2 && results.length === 0 && !loadingSearch && (
            <p className="mt-2 text-[11px] text-amber-600">No operators found. Try a different search term.</p>
          )}
        </div>
      )}

      {/* INVITE MODE: info panel */}
      {mode === "INVITE" && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5 text-sm text-indigo-950 shadow-sm space-y-2">
          <p className="font-bold flex items-center gap-1.5 text-indigo-900">
            <span>🔗</span>
            <span>How Send via Link works</span>
          </p>
          <ul className="list-inside list-disc space-y-1 text-[12px] text-indigo-800 font-medium leading-relaxed">
            <li>Submit this form to generate a secure shareable link.</li>
            <li>Share the link via WhatsApp, Email, or SMS with any operator.</li>
            <li>Recipient opens the link to view application details.</li>
            <li>Logged-in operators can click <strong>&ldquo;Claim &amp; Process&rdquo;</strong> to assign it directly to themselves.</li>
            <li>Link remains valid for <strong>7 days</strong>.</li>
          </ul>
        </div>
      )}
    </section>
  );
}
