import type { BuildingView } from "../lib/availability";
import { BuildingAccordion } from "./BuildingAccordion";

type BuildingListProps = {
  buildings: BuildingView[];
  expandedBuildingCode: string | null;
  onToggleBuilding: (code: string) => void;
};

export function BuildingList({
  buildings,
  expandedBuildingCode,
  onToggleBuilding,
}: BuildingListProps) {
  if (buildings.length === 0) {
    return (
      <p className="building-list__empty">
        No class-free periods to show today.
      </p>
    );
  }

  return (
    <section className="building-list" aria-label="Buildings">
      <ul className="building-list__items">
        {buildings.map((building) => (
          <BuildingAccordion
            key={building.code}
            building={building}
            expanded={expandedBuildingCode === building.code}
            onToggle={() => onToggleBuilding(building.code)}
          />
        ))}
      </ul>
    </section>
  );
}
