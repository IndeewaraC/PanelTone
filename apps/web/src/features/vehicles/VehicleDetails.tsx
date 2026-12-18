import type { Vehicle } from "@paneltone/shared";

const currentYear = new Date().getFullYear();
const years = Array.from({ length: currentYear - 1949 }, (_, index) => currentYear + 1 - index);
const brands = [
  "Acura",
  "Audi",
  "BMW",
  "Buick",
  "Cadillac",
  "Chevrolet",
  "Chrysler",
  "Dodge",
  "Ford",
  "GMC",
  "Honda",
  "Hyundai",
  "Infiniti",
  "Jeep",
  "Kia",
  "Lexus",
  "Mazda",
  "Mercedes-Benz",
  "Mitsubishi",
  "Nissan",
  "Ram",
  "Subaru",
  "Tesla",
  "Toyota",
  "Volkswagen",
  "Volvo",
  "Other",
];

export function VehicleDetails({ vehicle }: { vehicle?: Vehicle | undefined }) {
  const availableYears = vehicle && !years.includes(vehicle.year) ? [vehicle.year, ...years] : years;
  const availableBrands = vehicle && !brands.includes(vehicle.brand) ? [vehicle.brand, ...brands] : brands;
  return (
    <div className="field-grid">
      <label>
        Year
        <select name="vehicleYear" defaultValue={vehicle?.year ?? ""} required>
          <option value="" disabled>
            Select year
          </option>
          {availableYears.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>
      </label>
      <label>
        Brand
        <select name="vehicleBrand" defaultValue={vehicle?.brand ?? ""} required>
          <option value="" disabled>
            Select brand
          </option>
          {availableBrands.map((brand) => (
            <option key={brand} value={brand}>
              {brand}
            </option>
          ))}
        </select>
      </label>
      <label className="full-width">
        Model
        <input
          name="vehicleModel"
          defaultValue={vehicle?.model ?? ""}
          placeholder="e.g. Camry SE"
          maxLength={120}
          autoComplete="off"
          required
        />
      </label>
    </div>
  );
}
