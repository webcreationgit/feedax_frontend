"use client";

import { Search } from "lucide-react";
import { useMemo, useState } from "react";

import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type {
  PickerAnimalOption,
  PickerFarmOption,
  PickerFarmerOption,
} from "@/features/admin/picker-data";

export interface FarmerFarmAnimalValue {
  farmerCode: string;
  farmCode: string;
  animalCode: string;
}

export function FarmerFarmAnimalPicker({
  farmers,
  farms,
  animals,
  initialFarmerCode = "",
  initialFarmCode = "",
  initialAnimalCode = "",
  farmerCode: controlledFarmerCode,
  farmCode: controlledFarmCode,
  animalCode: controlledAnimalCode,
  onChange,
  showSearch = true,
  showFarmer = true,
  showAnimal = true,
  activeAnimalsOnly = false,
  femaleOnlyAnimals = false,
  requiredFarm = false,
  requiredAnimal = false,
  farmEmptyLabel = "All farms",
  animalEmptyLabel = "All animals",
  farmerFieldName = "farmer_code",
  farmFieldName = "farm_code",
  animalFieldName = "animal_code",
  columns = 3,
}: {
  farmers: PickerFarmerOption[];
  farms: PickerFarmOption[];
  animals: PickerAnimalOption[];
  initialFarmerCode?: string;
  initialFarmCode?: string;
  initialAnimalCode?: string;
  farmerCode?: string;
  farmCode?: string;
  animalCode?: string;
  onChange?: (next: FarmerFarmAnimalValue) => void;
  showSearch?: boolean;
  showFarmer?: boolean;
  showAnimal?: boolean;
  activeAnimalsOnly?: boolean;
  femaleOnlyAnimals?: boolean;
  requiredFarm?: boolean;
  requiredAnimal?: boolean;
  farmEmptyLabel?: string;
  animalEmptyLabel?: string;
  farmerFieldName?: string;
  farmFieldName?: string;
  animalFieldName?: string;
  columns?: 2 | 3;
}) {
  const [search, setSearch] = useState("");
  const [innerFarmer, setInnerFarmer] = useState(initialFarmerCode);
  const [innerFarm, setInnerFarm] = useState(initialFarmCode);
  const [innerAnimal, setInnerAnimal] = useState(initialAnimalCode);

  const farmerCode = controlledFarmerCode ?? innerFarmer;
  const farmCode = controlledFarmCode ?? innerFarm;
  const animalCode = controlledAnimalCode ?? innerAnimal;

  const commit = (next: FarmerFarmAnimalValue) => {
    setInnerFarmer(next.farmerCode);
    setInnerFarm(next.farmCode);
    setInnerAnimal(next.animalCode);
    onChange?.(next);
  };

  const term = search.trim().toLowerCase();

  const filteredFarmers = useMemo(() => {
    if (!term) return farmers;
    return farmers.filter((farmer) =>
      `${farmer.full_name} ${farmer.farmer_code} ${farmer.mobile}`
        .toLowerCase()
        .includes(term),
    );
  }, [farmers, term]);

  const filteredFarms = useMemo(() => {
    return farms.filter((farm) => {
      if (farmerCode && farm.owner_farmer_code !== farmerCode) return false;
      if (!term) return true;
      return `${farm.farm_name} ${farm.farm_code} ${farm.owner_name ?? ""}`
        .toLowerCase()
        .includes(term);
    });
  }, [farms, farmerCode, term]);

  const filteredAnimals = useMemo(() => {
    return animals.filter((animal) => {
      if (activeAnimalsOnly && animal.animal_status !== "active") return false;
      if (femaleOnlyAnimals && animal.gender === "male") return false;
      if (farmCode && animal.farm_code !== farmCode) return false;
      if (!farmCode && farmerCode && animal.owner_farmer_code !== farmerCode) {
        return false;
      }
      if (!term) return true;
      return `${animal.animal_code} ${animal.animal_name ?? ""} ${animal.ear_tag_number ?? ""} ${animal.farm_name ?? ""}`
        .toLowerCase()
        .includes(term);
    });
  }, [animals, activeAnimalsOnly, femaleOnlyAnimals, farmCode, farmerCode, term]);

  const handleFarmerChange = (nextFarmer: string) => {
    const farmStillValid =
      !nextFarmer ||
      farms.some(
        (f) => f.farm_code === farmCode && f.owner_farmer_code === nextFarmer,
      );
    const nextFarm = farmStillValid ? farmCode : "";
    const animalStillValid =
      nextFarm !== "" &&
      animals.some((a) => a.animal_code === animalCode && a.farm_code === nextFarm);
    commit({
      farmerCode: nextFarmer,
      farmCode: nextFarm,
      animalCode: animalStillValid ? animalCode : "",
    });
  };

  const handleFarmChange = (nextFarm: string) => {
    const pickedFarm = farms.find((f) => f.farm_code === nextFarm);
    const nextFarmer = pickedFarm?.owner_farmer_code ?? farmerCode;
    const animalStillValid =
      nextFarm !== "" &&
      animals.some((a) => a.animal_code === animalCode && a.farm_code === nextFarm);
    commit({
      farmerCode: nextFarmer,
      farmCode: nextFarm,
      animalCode: animalStillValid ? animalCode : "",
    });
  };

  const handleAnimalChange = (nextAnimal: string) => {
    const pickedAnimal = animals.find((a) => a.animal_code === nextAnimal);
    const nextFarm = pickedAnimal?.farm_code ?? farmCode;
    const farmOwner = farms.find((f) => f.farm_code === nextFarm)?.owner_farmer_code;
    const nextFarmer =
      pickedAnimal?.owner_farmer_code ?? farmOwner ?? farmerCode;
    commit({
      farmerCode: nextFarmer,
      farmCode: nextFarm,
      animalCode: nextAnimal,
    });
  };

  return (
    <div className="space-y-2.5">
      {showSearch && (
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
          <Input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search farmer, farm, animal ID, ear tag..."
            className="pl-8 text-xs"
          />
        </div>
      )}

      <div
        className={
          columns === 2
            ? "grid gap-3 sm:grid-cols-2"
            : "grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
        }
      >
        {showFarmer && (
          <FormField label="Farmer" htmlFor={`picker_${farmerFieldName}`}>
            <Select
              id={`picker_${farmerFieldName}`}
              name={farmerFieldName}
              value={farmerCode}
              onChange={(event) => handleFarmerChange(event.target.value)}
            >
              <option value="">All farmers</option>
              {filteredFarmers.map((farmer) => (
                <option key={farmer.farmer_code} value={farmer.farmer_code}>
                  {farmer.full_name} ({farmer.farmer_code})
                </option>
              ))}
            </Select>
          </FormField>
        )}

        <FormField
          label="Farm"
          htmlFor={`picker_${farmFieldName}`}
          required={requiredFarm}
        >
          <Select
            id={`picker_${farmFieldName}`}
            name={farmFieldName}
            required={requiredFarm}
            value={farmCode}
            onChange={(event) => handleFarmChange(event.target.value)}
          >
            <option value="">{farmEmptyLabel}</option>
            {filteredFarms.map((farm) => (
              <option key={farm.farm_code} value={farm.farm_code}>
                {farm.farm_name} ({farm.farm_code})
              </option>
            ))}
          </Select>
        </FormField>

        {showAnimal && (
          <FormField
            label="Animal"
            htmlFor={`picker_${animalFieldName}`}
            required={requiredAnimal}
          >
            <Select
              id={`picker_${animalFieldName}`}
              name={animalFieldName}
              required={requiredAnimal}
              value={animalCode}
              onChange={(event) => handleAnimalChange(event.target.value)}
            >
              <option value="">{animalEmptyLabel}</option>
              {filteredAnimals.map((animal) => (
                <option key={animal.animal_code} value={animal.animal_code}>
                  {animal.animal_code}
                  {animal.animal_name ? ` — ${animal.animal_name}` : ""}
                  {animal.ear_tag_number ? ` [${animal.ear_tag_number}]` : ""}
                </option>
              ))}
            </Select>
          </FormField>
        )}
      </div>
    </div>
  );
}
