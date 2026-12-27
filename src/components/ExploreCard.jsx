// The link to the full simulator, on the home and unit pages.
export default function ExploreCard() {
  return (
    <a className="card plain" href="explore.html">
      <span className="icon">🔭</span>
      <span className="grow">
        <b className="title">Free explore</b>
        <span className="desc">The full sound wave simulator, with the clapper, the speaker and the Doppler street. Nothing is checked here.</span>
      </span>
      <span className="btn">Open</span>
    </a>
  );
}
