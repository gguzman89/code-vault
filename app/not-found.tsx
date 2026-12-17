import Link from "next/link";

export default function NotFound() {
  return (
    <div className="fade-in">
      <section className="av-hero">
        <h1 className="flicker">GAME OVER · 404</h1>
        <div className="sub">
          ESTA PANTALLA NO EXISTE EN EL VAULT <span className="blink">_</span>
        </div>
        <div style={{ marginTop: 40 }}>
          <Link href="/" className="btn lg">
            VOLVER AL VAULT
          </Link>
        </div>
      </section>
    </div>
  );
}
