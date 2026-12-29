interface Props {
  counts: boolean;
  onChange: (counts: boolean) => void;
}

/** The switch that decides if a video counts as "Watching" or as time away. */
export function CountVideos({ counts, onChange }: Props) {
  return (
    <section className="setting">
      <label>
        <input
          type="checkbox"
          checked={counts}
          onChange={(event) => {
            onChange(event.target.checked);
          }}
        />
        Count videos as &quot;Watching&quot; instead of &quot;Away&quot;
      </label>
      <p>
        Works while the app in front plays a video with sound. It can&apos;t tell if you left while
        the video was playing.
      </p>
    </section>
  );
}
