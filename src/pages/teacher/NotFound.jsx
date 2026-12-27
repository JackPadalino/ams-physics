import { Link } from 'react-router-dom';

export default function NotFound({ what }) {
  return (
    <>
      <p className="lead">That {what} wasn’t found.</p>
      <p><Link to="/teacher">Back to my classes</Link></p>
    </>
  );
}
