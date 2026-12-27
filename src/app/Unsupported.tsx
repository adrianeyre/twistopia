/** Stands in for the game in a browser that cannot run it. */
export function Unsupported({ missing }: { readonly missing: readonly string[] }) {
  return (
    <div className="title">
      <main className="title-main">
        <div className="title-card card" role="alert">
          <h1>Twistopia</h1>
          <p>A free 3D theme park game. Build a park, then walk in and ride everything.</p>
          <h2>This browser cannot run the game</h2>
          <p>It does not have:</p>
          <ul className="goals">
            {missing.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
          <p>
            Try the newest Chrome, Edge, Firefox or Safari on a computer. If you already have one,
            look in its settings for “hardware acceleration” or “graphics acceleration”, turn it on,
            and load this page again.
          </p>
          <p>Any parks that you saved in this browser are still here.</p>
          <button type="button" className="primary" onClick={() => location.reload()}>
            Try again
          </button>
        </div>
      </main>
    </div>
  );
}
