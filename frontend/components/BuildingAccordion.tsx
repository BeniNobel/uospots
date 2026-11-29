import type { BuildingView } from "../lib/availability";
import { RoomRow } from "./RoomRow";

type BuildingAccordionProps = {
  building: BuildingView;
  expanded: boolean;
  onToggle: () => void;
};

export function BuildingAccordion({
  building,
  expanded,
  onToggle,
}: BuildingAccordionProps) {
  const rowId = `building-${building.code.toLowerCase()}`;
  const panelId = `rooms-${building.code.toLowerCase()}`;

  return (
    <li id={rowId} className={`building building--${building.status}`}>
      <button
        type="button"
        className="building__toggle"
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={onToggle}
      >
        <span className="building__name">{building.name}</span>

        <span className="building__right">
          <span
            className={`building__badge building__badge--${building.status}`}
          >
            {building.status === "available"
              ? "open now"
              : building.status === "upcoming"
                ? "opening soon"
                : "unavailable"}
          </span>
          <span className="building__chevron" aria-hidden="true">
            ⌄
          </span>
        </span>
      </button>

      <div id={panelId} className="building__panel" hidden={!expanded}>
        <ul className="building__rooms">
          {building.rooms.map((room) => (
            <RoomRow
              key={room.number}
              buildingCode={building.code}
              room={room}
            />
          ))}
        </ul>
      </div>
    </li>
  );
}
