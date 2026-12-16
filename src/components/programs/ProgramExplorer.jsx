"use client";

import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { useApp } from "../../context/AppContext";
import { cacheGet, cacheSet, cacheTime, fetchJson } from "../../lib/client-data";
import {
  cityOf,
  codeOf,
  emptyFilters,
  facultyOf,
  fmtInt,
  languageOf,
  normalized,
  num,
  programOf,
  scoreAt,
  uniOf,
} from "../../lib/program-utils";
import { AlertIcon, SearchIcon, SlidersIcon } from "../ui/Icons";
import FilterPanel from "./FilterPanel";
import ProgramDetailModal from "./ProgramDetailModal";
import ProgramResults from "./ProgramResults";

const FILTERS_KEY = "yokTercih.programFilters.v1";

export default function ProgramExplorer() {
  const { profile, preferences, ready, togglePreference } = useApp();
  const [filters, setFilters] = useState(emptyFilters);
  const [filtersReady, setFiltersReady] = useState(false);
  const [selectedPrograms, setSelectedPrograms] = useState([]);
  const [selectedCities, setSelectedCities] = useState([]);
  const [lookups, setLookups] = useState({
    programs: [],
    cities: [],
    universities: [],
    languages: [],
  });
  const [programs, setPrograms] = useState([]);
  const [pageData, setPageData] = useState({ totalElements: 0, totalPages: 1 });
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({
    type: "info",
    text: "YÖK program verileri yükleniyor…",
  });
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [detailProgram, setDetailProgram] = useState(null);
  const initialized = useRef(false);
  const quickSearchUsed = useRef(false);

  const initializeData = useEffectEvent((initialFilters, initialPrograms, initialCities) => {
    loadLookups();
    search(0, initialFilters, initialPrograms, initialCities);
  });
  const runQuickSearch = useEffectEvent((query) => {
    quickSearchUsed.current = Boolean(query);
    search(0, filters, selectedPrograms, selectedCities);
  });

  const lookupOptions = (list, nameKeys, idKeys) => {
    const unique = new Map();
    list.forEach((item) => {
      const id = idKeys.map((key) => item?.[key]).find((value) => value != null);
      const name = nameKeys.map((key) => item?.[key]).find(Boolean);
      if (id != null && name && !unique.has(String(id))) unique.set(String(id), { id, name });
    });
    return [...unique.values()];
  };

  const programOptions = useMemo(
    () =>
      lookupOptions(
        lookups.programs,
        ["birimGrupAdi", "birim_grup_adi"],
        ["birimGrupId", "birim_grup_id"],
      ),
    [lookups.programs],
  );
  const cityOptions = useMemo(
    () => lookupOptions(lookups.cities, ["ilAdi", "il_adi"], ["ilKodu", "il_kodu"]),
    [lookups.cities],
  );
  const universityOptions = useMemo(
    () =>
      lookupOptions(
        lookups.universities,
        ["universiteAdi", "universite_adi"],
        ["universiteId", "universite_id"],
      ),
    [lookups.universities],
  );
  const languageOptions = useMemo(
    () =>
      lookupOptions(
        lookups.languages,
        ["ogrenimDiliAdi", "ogrenim_dili_adi"],
        ["ogrenimDiliId", "ogrenim_dili_id"],
      ),
    [lookups.languages],
  );

  useEffect(() => {
    if (!ready || initialized.current) return;
    initialized.current = true;
    let stored = null;
    try {
      stored = JSON.parse(localStorage.getItem(FILTERS_KEY));
    } catch {}

    const storedFilters =
      stored?.filters && typeof stored.filters === "object" ? stored.filters : {};
    const initialFilters = Object.fromEntries(
      Object.keys(emptyFilters).map((key) => [
        key,
        typeof storedFilters[key] === "string"
          ? storedFilters[key]
          : key === "scoreType"
            ? profile.scoreType || "SAY"
            : emptyFilters[key],
      ]),
    );
    const validSelections = (value) =>
      Array.isArray(value)
        ? value.filter(
            (item) =>
              item &&
              (typeof item.id === "string" || typeof item.id === "number") &&
              typeof item.name === "string",
          )
        : [];
    const initialPrograms = validSelections(stored?.selectedPrograms);
    const initialCities = validSelections(stored?.selectedCities);

    setFilters(initialFilters);
    setSelectedPrograms(initialPrograms);
    setSelectedCities(initialCities);
    setFiltersReady(true);
    initializeData(initialFilters, initialPrograms, initialCities);
  }, [ready, profile.scoreType]);

  useEffect(() => {
    if (!filtersReady) return;
    try {
      localStorage.setItem(
        FILTERS_KEY,
        JSON.stringify({ filters, selectedPrograms, selectedCities }),
      );
    } catch {}
  }, [filtersReady, filters, selectedPrograms, selectedCities]);

  useEffect(() => {
    const refresh = () => refreshData();
    window.addEventListener("yok:refresh", refresh);
    return () => window.removeEventListener("yok:refresh", refresh);
  });

  useEffect(() => {
    if (!programOptions.length || !cityOptions.length || !universityOptions.length) return;
    const query = filters.query.trim();
    if (query.length === 1 || (!query && !quickSearchUsed.current)) return;
    const timer = window.setTimeout(() => {
      runQuickSearch(query);
    }, 450);
    return () => window.clearTimeout(timer);
  }, [filters.query, programOptions, cityOptions, universityOptions]);

  async function loadLookups(forceRefresh = false) {
    const cached = !forceRefresh && (await cacheGet("lookups"));
    if (cached?.data) {
      setLookups(cached.data);
      return cached.data;
    }
    try {
      const liveData = await fetchJson(`/api/data/lookups${forceRefresh ? "?refresh=1" : ""}`);
      const next = {
        programs: liveData.programs || [],
        cities: liveData.cities || [],
        universities: liveData.universities || [],
        languages: liveData.languages || [],
        generatedAt: liveData.generatedAt,
      };
      setLookups(next);
      await cacheSet("lookups", next);
      return next;
    } catch (error) {
      setMessage({
        type: "error",
        text: `Referans verileri okunamadı: ${error.message}`,
      });
      return null;
    }
  }

  const setFilter = (key, value) => setFilters((current) => ({ ...current, [key]: value }));

  const addSelection = (kind) => {
    const isProgram = kind === "program";
    const input = filters[kind].trim();
    const options = isProgram ? programOptions : cityOptions;
    if (!input) return;
    const found =
      options.find((item) => normalized(item.name) === normalized(input)) ||
      options.find((item) => normalized(item.name).includes(normalized(input)));
    if (!found) {
      return setMessage({
        type: "warn",
        text: `“${input}” için eşleşme bulunamadı.`,
      });
    }
    const list = isProgram ? selectedPrograms : selectedCities;
    if (!list.some((item) => String(item.id) === String(found.id))) {
      (isProgram ? setSelectedPrograms : setSelectedCities)([...list, found]);
    }
    setFilter(kind, "");
  };

  async function search(
    targetPage = 0,
    activeFilters = filters,
    activePrograms = selectedPrograms,
    activeCities = selectedCities,
    forceRefresh = false,
  ) {
    setLoading(true);
    setMessage({
      type: "info",
      text: forceRefresh ? "YÖK verileri yeniden sorgulanıyor…" : "YÖK verileri kontrol ediliyor…",
    });
    try {
      const query = normalized(activeFilters.query.trim());
      const exact = (items) => items.filter((item) => normalized(item.name) === query);
      const partial = (items) =>
        items.filter((item) => normalized(item.name).includes(query)).slice(0, 100);
      let quickPrograms = [];
      let quickCities = [];
      let quickUniversities = [];
      if (query) {
        if (exact(cityOptions).length) quickCities = exact(cityOptions);
        else if (exact(programOptions).length) quickPrograms = exact(programOptions);
        else if (exact(universityOptions).length) quickUniversities = exact(universityOptions);
        else if (partial(programOptions).length) quickPrograms = partial(programOptions);
        else if (partial(universityOptions).length) quickUniversities = partial(universityOptions);
        else quickCities = partial(cityOptions);
      }
      const programIds = [
        ...new Set([...activePrograms, ...quickPrograms].map((item) => Number(item.id))),
      ];
      const cityIds = [...new Set([...activeCities, ...quickCities].map((item) => Number(item.id)))];
      const universityIds = [...new Set(quickUniversities.map((item) => Number(item.id)))];
      const requestBody = {
        filters: {
          query: activeFilters.query || null,
          puanTuru: activeFilters.scoreType || null,
          universiteId: universityIds,
          birimGrupId: programIds,
          ilKodu: cityIds,
          birimTuruId: activeFilters.degree ? Number(activeFilters.degree) : null,
          universiteTuru: activeFilters.uniType || null,
          ogrenimDili: activeFilters.language || null,
          minBasariSirasi: num(activeFilters.minRank),
          maxBasariSirasi: num(activeFilters.maxRank),
          minPuan: num(activeFilters.minScore),
          maxPuan: num(activeFilters.maxScore),
        },
        page: targetPage,
        size: 50,
        sortBy: "basariSirasi",
        direction: "ASC",
      };
      const cacheKey = `search:${JSON.stringify(requestBody)}`;
      const cached = !forceRefresh && (await cacheGet(cacheKey));
      const data =
        cached?.data ||
        (await fetchJson("/api/data/search", {
          method: "POST",
          body: JSON.stringify({ ...requestBody, forceRefresh }),
        }));
      if (!cached?.data) await cacheSet(cacheKey, data);
      setPrograms(Array.isArray(data.content) ? data.content : []);
      setPageData(data);
      setPage(targetPage);
      const guideYear = Number(data.yil || data.content?.[0]?.yil || new Date().getFullYear());
      const sourceText = cached?.savedAt
        ? `Tarayıcı önbelleği (${cacheTime(cached.savedAt)})`
        : data.cacheStatus === "hit"
          ? "Sunucu önbelleği"
          : "Canlı YÖK API";
      setMessage({
        type: "success",
        text: `${sourceText} · ${guideYear} kılavuzu ve yerleştirme verileri`,
      });
    } catch (error) {
      setPrograms([]);
      setMessage({
        type: "error",
        text: `Veriler alınamadı: ${error.message}`,
      });
    } finally {
      setLoading(false);
    }
  }

  const refreshData = async () => {
    await loadLookups(true);
    await search(page, filters, selectedPrograms, selectedCities, true);
  };

  const resetFilters = () => {
    const next = { ...emptyFilters, scoreType: profile.scoreType };
    setFilters(next);
    setSelectedPrograms([]);
    setSelectedCities([]);
    search(0, next, [], []);
  };

  const handleToggle = (program) => {
    const result = togglePreference(program);
    if (!result.ok) setMessage({ type: "warn", text: result.message });
  };

  const visiblePrograms = useMemo(
    () =>
      programs.filter((program) => {
        const haystack = normalized(
          [
            programOf(program),
            uniOf(program),
            cityOf(program),
            facultyOf(program),
            codeOf(program),
          ].join(" "),
        );
        const queryTokens = normalized(filters.query).split(/\s+/).filter(Boolean);
        if (queryTokens.length && !queryTokens.every((token) => haystack.includes(token))) {
          return false;
        }
        if (filters.minScore && (scoreAt(program) ?? -Infinity) < Number(filters.minScore)) {
          return false;
        }
        if (filters.maxScore && (scoreAt(program) ?? Infinity) > Number(filters.maxScore)) {
          return false;
        }
        if (
          filters.language &&
          !normalized(languageOf(program)).includes(normalized(filters.language))
        ) {
          return false;
        }
        return true;
      }),
    [programs, filters.query, filters.minScore, filters.maxScore, filters.language],
  );

  const activeFilterCount =
    selectedPrograms.length +
    selectedCities.length +
    [
      filters.scoreType,
      filters.degree,
      filters.uniType,
      filters.language,
      filters.minRank,
      filters.maxRank,
    ].filter(Boolean).length;

  const isAlert = message.type === "error" || message.type === "warn";

  return (
    <main className="hero-spotlight mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
      <header className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[var(--text-primary)] sm:text-3xl">
            Programlar
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            {isAlert ? "YÖK Atlas verileri" : message.text}
          </p>
        </div>

        <div className="font-mono-num inline-flex w-fit items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-secondary)]">
          <span className="font-semibold text-[var(--accent-text)]">
            {fmtInt(visiblePrograms.length)}
          </span>
          <span>gösteriliyor · toplam</span>
          <span className="font-semibold text-[var(--text-primary)]">
            {fmtInt(pageData.totalElements ?? 0)}
          </span>
        </div>
      </header>

      <div className="surface mb-4 flex flex-col gap-2 p-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            value={filters.query}
            onChange={(event) => setFilter("query", event.target.value)}
            placeholder="Program, üniversite, şehir veya ÖSYM kodu"
            className="pl-9"
          />
        </div>

        <button
          type="button"
          aria-expanded={filtersOpen}
          onClick={() => setFiltersOpen((current) => !current)}
          className={`btn-secondary shrink-0 justify-between sm:justify-center ${
            filtersOpen ? "border-[var(--accent-border)] text-[var(--text-primary)]" : ""
          }`}
        >
          <SlidersIcon size={15} />
          <span>Filtreler</span>
          {activeFilterCount > 0 && (
            <span className="font-mono-num rounded-[var(--radius-xs)] bg-[var(--accent-soft)] px-1.5 py-0.5 text-[11px] text-[var(--accent-text)]">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      <FilterPanel
        open={filtersOpen}
        filters={filters}
        setFilter={setFilter}
        selectedPrograms={selectedPrograms}
        selectedCities={selectedCities}
        setSelectedPrograms={setSelectedPrograms}
        setSelectedCities={setSelectedCities}
        programOptions={programOptions}
        cityOptions={cityOptions}
        languageOptions={languageOptions}
        addSelection={addSelection}
        onReset={resetFilters}
        onApply={() => search(0)}
      />

      {isAlert && (
        <div
          role={message.type === "error" ? "alert" : "status"}
          className={`status-bar mb-4 ${message.type}`}
        >
          <AlertIcon size={16} />
          <span>{message.text}</span>
        </div>
      )}

      <ProgramResults
        programs={visiblePrograms}
        loading={loading}
        profile={profile}
        preferences={preferences}
        onTogglePreference={handleToggle}
        onDetails={setDetailProgram}
        page={page}
        pageData={pageData}
        onPage={(target) => search(target)}
      />

      <ProgramDetailModal
        key={codeOf(detailProgram)}
        program={detailProgram}
        onClose={() => setDetailProgram(null)}
        onMessage={setMessage}
      />
    </main>
  );
}
