import { SearchIcon, TrashIcon } from "../ui/Icons";
import MultiPicker from "./MultiPicker";

export default function FilterPanel({
  open,
  filters,
  setFilter,
  selectedPrograms,
  selectedCities,
  setSelectedPrograms,
  setSelectedCities,
  programOptions,
  cityOptions,
  languageOptions,
  addSelection,
  onReset,
  onApply,
}) {
  if (!open) return null;

  return (
    <section
      aria-label="Filtre seçenekleri"
      className="surface mb-4 p-4 sm:p-5"
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="flex flex-col gap-1.5">
          <span className="form-label">Puan türü</span>
          <select
            value={filters.scoreType}
            onChange={(event) => setFilter("scoreType", event.target.value)}
          >
            <option value="">Tümü</option>
            <option>SAY</option>
            <option>EA</option>
            <option>SÖZ</option>
            <option>DİL</option>
            <option>TYT</option>
          </select>
        </label>

        <MultiPicker
          label="Program"
          placeholder="Bilgisayar Mühendisliği"
          value={filters.program}
          onChange={(value) => setFilter("program", value)}
          onAdd={() => addSelection("program")}
          selected={selectedPrograms}
          onRemove={(id) =>
            setSelectedPrograms(
              selectedPrograms.filter((item) => String(item.id) !== String(id)),
            )
          }
          options={programOptions}
        />

        <MultiPicker
          label="Şehir"
          placeholder="İstanbul"
          value={filters.city}
          onChange={(value) => setFilter("city", value)}
          onAdd={() => addSelection("city")}
          selected={selectedCities}
          onRemove={(id) =>
            setSelectedCities(
              selectedCities.filter((item) => String(item.id) !== String(id)),
            )
          }
          options={cityOptions}
        />

        <label className="flex flex-col gap-1.5">
          <span className="form-label">Program düzeyi</span>
          <select
            value={filters.degree}
            onChange={(event) => setFilter("degree", event.target.value)}
          >
            <option value="">Tümü</option>
            <option value="46">Lisans</option>
            <option value="47">Ön Lisans</option>
          </select>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="form-label">Üniversite türü</span>
          <select
            value={filters.uniType}
            onChange={(event) => setFilter("uniType", event.target.value)}
          >
            <option value="">Tümü</option>
            <option value="DEVLET">Devlet</option>
            <option value="VAKIF">Vakıf</option>
          </select>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="form-label">Eğitim dili</span>
          <select
            value={filters.language}
            onChange={(event) => setFilter("language", event.target.value)}
          >
            <option value="">Tümü</option>
            {languageOptions.map((language) => (
              <option key={language.id} value={language.name}>
                {language.name}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="form-label">En az başarı sırası</span>
          <input
            type="number"
            inputMode="numeric"
            className="font-mono-num [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            value={filters.minRank}
            onChange={(event) => setFilter("minRank", event.target.value)}
            placeholder="50000"
          />
        </label>

        <label className="flex flex-col gap-1.5">
          <span className="form-label">En çok başarı sırası</span>
          <input
            type="number"
            inputMode="numeric"
            className="font-mono-num [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            value={filters.maxRank}
            onChange={(event) => setFilter("maxRank", event.target.value)}
            placeholder="150000"
          />
        </label>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-4">
        <button type="button" className="btn-ghost" onClick={onReset}>
          <TrashIcon size={15} />
          <span>Sıfırla</span>
        </button>
        <button type="button" className="btn-primary" onClick={onApply}>
          <SearchIcon size={15} />
          <span>Filtrele</span>
        </button>
      </div>
    </section>
  );
}
