/** A notice that something went wrong. */
export function Problem({ text }: { text: string }) {
  return (
    <p className="notice" role="alert">
      {text}
    </p>
  );
}
