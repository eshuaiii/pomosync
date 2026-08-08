import { Link } from "react-router";
import "./NotFoundPage.css";

export default function NotFoundPage() {
  return (
    <div className="not-found">
      <div className="not-found__card">
        <h1>Page not found</h1>
        <p>The page you're looking for doesn't exist.</p>
        <Link className="not-found__home-link" to="/">
          Back to home
        </Link>
      </div>
    </div>
  );
}
