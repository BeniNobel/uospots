import * as Popover from "@radix-ui/react-popover";

export default function ImportantNotes() {
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button type="button" className="important-notes__trigger" aria-label="Show important notes">
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.7" />
            <path
              d="M12 11v6"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
            <circle cx="12" cy="8" r="1.1" fill="currentColor" />
          </svg>
        </button>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          className="important-notes__panel"
          align="center"
          sideOffset={8}
          collisionPadding={16}
        >
          <h2>Important Notes</h2>

          <ul>
            <li>
              Building and room access may be restricted to specific faculties or
              departments.
            </li>
            <li>
              Displayed availability reflects official class schedules only.
            </li>
            <li>Rooms may be occupied by meetings or study groups.</li>
            <li>
              Select a map indicator to view that building’s room schedules.
            </li>
          </ul>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
