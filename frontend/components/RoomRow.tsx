import type { RoomView } from "../lib/availability";
import { formatWindow } from "../lib/formatTime";

type RoomRowProps = {
  buildingCode: string;
  room: RoomView;
};

export function RoomRow({ buildingCode, room }: RoomRowProps) {
  return (
    <li className={`room-row room-row--${room.status}`}>
      <div className="room-row__identity">
        <span className="room-row__name">
          {buildingCode} {room.number}
        </span>

        <span
          className={`room-row__dot room-row__dot--${room.status}`}
          aria-hidden="true"
        />
        <span className="sr-only">{room.status}</span>
      </div>

      <ul className="room-row__windows" aria-label="Class-free times today">
        {room.windows.map((window) => (
          <li key={`${window.start}-${window.end}`}>{formatWindow(window)}</li>
        ))}
      </ul>
    </li>
  );
}
