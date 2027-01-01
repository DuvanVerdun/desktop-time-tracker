interface Props {
  connected: boolean;
  folder: string;
}

/** Tells if the Chrome add-on works, and how to install it. */
export function AddOn({ connected, folder }: Props) {
  return (
    <section className="card" aria-label="Websites">
      <h2>Websites</h2>
      {connected ? (
        <p>
          ✓ The Chrome add-on is working. Time in Chrome is split by website, and private windows
          are never recorded.
        </p>
      ) : (
        <>
          <p>
            Chrome counts as one app until you install the add-on. With it, time is split by website
            and private windows are never recorded.
          </p>
          <ol>
            <li>
              Open <code>chrome://extensions</code> in Chrome.
            </li>
            <li>
              Turn on <strong>Developer mode</strong>, at the top right.
            </li>
            <li>
              Click <strong>Load unpacked</strong> and choose this folder: <code>{folder}</code>
            </li>
          </ol>
        </>
      )}
    </section>
  );
}
