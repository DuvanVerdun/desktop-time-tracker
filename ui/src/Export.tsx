/** Links that save everything as a file. */
export function Export() {
  return (
    <section className="card">
      <h2>Export</h2>
      <p>Saves everything that was recorded. CSV opens in Excel, and JSON is for other programs.</p>
      <div className="line">
        <a className="button" href="/api/export/csv" download>
          Save as CSV
        </a>
        <a className="button" href="/api/export/json" download>
          Save as JSON
        </a>
      </div>
    </section>
  );
}
