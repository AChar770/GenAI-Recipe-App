import { Link } from "react-router-dom";

function NotFoundPage() {
  return (
    <section className="page-shell empty-state">
      <h1>Page not found</h1>
      <p>The page you requested does not exist.</p>
      <Link to="/" className="primary-button">
        Go to Recipe List
      </Link>
    </section>
  );
}

export default NotFoundPage;
