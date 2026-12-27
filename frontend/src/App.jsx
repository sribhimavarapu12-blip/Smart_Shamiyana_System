
import { useState } from "react";
import CustomerPage from "./CustomerPage";
import OwnerDashboard from "./OwnerDashboard";
import "./App.css";

function App() {
  const [page, setPage] = useState("customer");

  return (
    <div className="main-website">
      <header className="premium-header">
        <div className="brand">
          <span className="brand-icon">✦</span>
          <div>
            <h2>SMART SHAMIYANA</h2>
            <p>PREMIUM EVENT ARRANGEMENTS</p>
          </div>
        </div>

        <nav className="main-navigation">
          <button
            className={page === "customer" ? "nav-active" : ""}
            onClick={() => setPage("customer")}
          >
            Customer Booking
          </button>

          <button
            className={page === "owner" ? "nav-active" : ""}
            onClick={() => setPage("owner")}
          >
            Owner Dashboard
          </button>
        </nav>
      </header>

      <main className="main-content">
        {page === "customer" ? (
          <CustomerPage />
        ) : (
          <OwnerDashboard />
        )}
      </main>
    </div>
  );
}

export default App;
