export default function StatusLegend() {
  return (
    <aside className="status-legend" aria-label="Room status legend">
      <ul>
        <li>
          <span className="status-legend__dot status-legend__dot--unavailable" />
          <span className="status-legend__label status-legend__label--unavailable">unavailable</span>
        </li>
        <li>
          <span className="status-legend__dot status-legend__dot--upcoming" />
          <span className="status-legend__label status-legend__label--upcoming">opening soon</span>
        </li>
        <li>
          <span className="status-legend__dot status-legend__dot--available" />
          <span className="status-legend__label status-legend__label--available">open now</span>
        </li>
      </ul>
    </aside>
  );
}
