import LoginCard from './LoginCard.jsx';

export default function CannotLoad() {
  return (
    <LoginCard title="Can’t load your work">
      <p>Check your internet, then try again.</p>
      <button className="btn primary" onClick={() => location.reload()}>Try again</button>
    </LoginCard>
  );
}
