// Shows "Loading…" or a problem until `data` arrives, then calls children(data).
// `missing` is what to show when the thing we looked for doesn't exist (data is null).
export default function LoadGate({ load: { data, failed, reload }, what = 'page', missing = null, children }) {
  if (failed) return (
    <>
      <p className="lead">Couldn’t load this {what}. Check your internet, then try again.</p>
      <p><button className="btn primary" onClick={reload}>Try again</button></p>
    </>
  );
  if (data === undefined) return <p className="lead">Loading…</p>;
  return data === null ? missing : children(data);
}
