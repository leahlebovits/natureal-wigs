import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="center-screen">
      <div className="card notfound-card">
        <h1>Page not found</h1>
        <p>The route you attempted does not exist.</p>
        <Link className="button-link" to="/login">Return to login</Link>
      </div>
    </div>
  );
}
