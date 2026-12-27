// The card in the middle of the page that every signing-in screen uses.
export default function LoginCard({ title, children }) {
  return (
    <main className="login">
      <div className="login-card">
        <span className="logo">~</span>
        <h1>{title}</h1>
        {children}
      </div>
    </main>
  );
}
