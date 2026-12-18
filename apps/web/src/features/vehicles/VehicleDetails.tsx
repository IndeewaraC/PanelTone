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

export function VehicleDetails() {
  return (
    <div className="field-grid">
      <label>
        Year
        <select name="vehicleYear" defaultValue="" required>
          <option value="" disabled>
            Select year
          </option>
          {years.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>
      </label>
      <label>
        Brand
        <select name="vehicleBrand" defaultValue="" required>
          <option value="" disabled>
            Select brand
          </option>
          {brands.map((brand) => (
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
          placeholder="e.g. Camry SE"
          maxLength={120}
          autoComplete="off"
          required
        />
      </label>
    </div>
  );
}
