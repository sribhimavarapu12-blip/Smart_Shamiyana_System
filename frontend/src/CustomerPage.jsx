
import { useState } from "react";
import "./App.css";

function CustomerPage() {
  const [form, setForm] = useState({
    customer_name: "",
    phone: "",
    event_date: "",
    event_time: "",
    location: "",
    requirements: "",
    is_emergency: false,
  });

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const [bookingId, setBookingId] = useState("");
  const [bookingResult, setBookingResult] = useState(null);
  const [statusError, setStatusError] = useState("");
  const [checking, setChecking] = useState(false);

  const today = new Date().toLocaleDateString("en-CA");

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm({
      ...form,
      [name]: type === "checkbox" ? checked : value,
    });
  };

  // Submit new booking
  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const response = await fetch(
        "https://smart-shamiyana-backend.onrender.com/api/bookings",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(form),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Booking failed");
      }

      setMessage(
        `Booking submitted successfully! Your Booking ID is ${data.booking_id}. Status: Pending. Please save your Booking ID to check your status later.`
      );

      setForm({
        customer_name: "",
        phone: "",
        event_date: "",
        event_time: "",
        location: "",
        requirements: "",
        is_emergency: false,
      });
    } catch (error) {
      setMessage(
        error.message ||
          "Unable to submit booking. Please check the backend server."
      );
    } finally {
      setLoading(false);
    }
  };

  // Check booking status
  const handleCheckStatus = async (e) => {
    e.preventDefault();

    setBookingResult(null);
    setStatusError("");

    if (!bookingId.trim() || !/^\d+$/.test(bookingId.trim())) {
      setStatusError("Please enter a valid numeric Booking ID.");
      return;
    }

    setChecking(true);

    try {
      const response = await fetch(
        `https://smart-shamiyana-backend.onrender.com/api/bookings/${bookingId.trim()}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to find booking.");
      }

      setBookingResult(data);
    } catch (error) {
      setStatusError(error.message);
    } finally {
      setChecking(false);
    }
  };

  const getStatusClass = (status) => {
    if (status === "Approved") return "status-approved";
    if (status === "Rejected") return "status-rejected";
    return "status-pending";
  };

  return (
    <div className="app">
      {/* CUSTOMER HERO SECTION */}
      <section className="hero" id="home">
        <div className="hero-content">
          <p className="tagline">MAKE EVERY EVENT SPECIAL</p>

          <h1>
            Celebrate Your
            <br />
            Moments With
            <br />
            <span>Beautiful Setups.</span>
          </h1>

          <p className="hero-description">
            Book shamiyana arrangements for weddings,
            family functions and special occasions.
            Plan your event in advance with ease.
          </p>

          <a href="#booking" className="primary-button">
            Book Your Event →
          </a>
        </div>

        <div className="hero-image">
          <div className="image-overlay">
            <h3>Make Your Events Memorable</h3>
            <p>Simple booking. Better planning.</p>
          </div>
        </div>
      </section>

      {/* SERVICES SECTION */}
      <section className="services" id="services">
        <p className="section-label">WHAT WE PROVIDE</p>
        <h2>Our Services</h2>

        <p className="section-description">
          Everything you need to arrange your special occasion.
        </p>

        <div className="service-grid">
          <div className="service-card">
            <span>⛺</span>
            <h3>Shamiyana Setup</h3>
            <p>Event tent and shamiyana arrangements.</p>
          </div>

          <div className="service-card">
            <span>🪑</span>
            <h3>Chairs & Tables</h3>
            <p>Seating and table arrangements for guests.</p>
          </div>

          <div className="service-card">
            <span>🎉</span>
            <h3>Event Arrangements</h3>
            <p>Support for functions and celebrations.</p>
          </div>
        </div>
      </section>

      {/* BOOKING FORM */}
      <section className="booking-section" id="booking">
        <div className="booking-intro">
          <p className="section-label">PLAN AHEAD</p>
          <h2>Book Your Event</h2>

          <p>
            Share your event details. Our owner will
            check availability and contact you to confirm
            the booking.
          </p>

          <div className="booking-note">
            <strong>Important</strong>
            <p>
              Submitting this form sends a booking request.
              Your booking is not confirmed until the owner
              approves it.
            </p>
          </div>
        </div>

        <form className="booking-form" onSubmit={handleSubmit}>
          <h3>Booking Details</h3>

          <label>Customer Name</label>
          <input
            type="text"
            name="customer_name"
            placeholder="Enter your full name"
            value={form.customer_name}
            onChange={handleChange}
            required
          />

          <label>Phone Number</label>
          <input
            type="tel"
            name="phone"
            placeholder="Enter your phone number"
            value={form.phone}
            onChange={handleChange}
            required
            pattern="[0-9]{10}"
            title="Enter a valid 10-digit phone number"
          />

          <div className="form-row">
            <div>
              <label>Event Date</label>
              <input
                type="date"
                name="event_date"
                min={today}
                value={form.event_date}
                onChange={handleChange}
                required
              />
            </div>

            <div>
              <label>Event Time</label>
              <input
                type="time"
                name="event_time"
                value={form.event_time}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <label>Event Location</label>
          <input
            type="text"
            name="location"
            placeholder="Enter event location"
            value={form.location}
            onChange={handleChange}
            required
          />

          <label>Required Items / Details</label>
          <textarea
            name="requirements"
            placeholder="Example: Shamiyana, 50 chairs, 5 tables..."
            value={form.requirements}
            onChange={handleChange}
            required
            rows="4"
          />

          <label className="emergency-option">
            <input
              type="checkbox"
              name="is_emergency"
              checked={form.is_emergency}
              onChange={handleChange}
            />
            <span>
              This is a last-minute / emergency request
            </span>
          </label>

          <button type="submit" disabled={loading}>
            {loading ? "Submitting..." : "Submit Booking Request"}
          </button>

          {message && (
            <div className="response-message" role="status">
              {message}
            </div>
          )}
        </form>
      </section>

      {/* CHECK BOOKING STATUS */}
      <section className="status-section" id="check-status">
        <div className="status-container">
          <p className="section-label">TRACK YOUR REQUEST</p>

          <h2>Check Booking Status</h2>

          <p className="status-description">
            Enter your Booking ID to check whether your
            booking request is Pending, Approved or Rejected.
          </p>

          <form
            className="status-form"
            onSubmit={handleCheckStatus}
          >
            <label htmlFor="bookingId">Your Booking ID</label>

            <input
              id="bookingId"
              type="text"
              inputMode="numeric"
              placeholder="Enter your Booking ID"
              value={bookingId}
              onChange={(e) => setBookingId(e.target.value)}
              required
            />

            <button type="submit" disabled={checking}>
              {checking ? "Checking..." : "Check Status"}
            </button>
          </form>

          {statusError && (
            <div className="status-error" role="alert">
              {statusError}
            </div>
          )}

          {bookingResult && (
            <div className="status-result">
              <h3>Booking Status</h3>

              <p>
                <strong>Booking ID:</strong> #{bookingResult.id}
              </p>

              <p>
                <strong>Status:</strong>{" "}
                <span
                  className={`status-badge ${getStatusClass(
                    bookingResult.status
                  )}`}
                >
                  {bookingResult.status}
                </span>
              </p>

              {bookingResult.status === "Pending" && (
                <p className="status-message">
                  Your request is waiting for owner approval.
                </p>
              )}

              {bookingResult.status === "Approved" && (
                <p className="status-message">
                  Your booking request has been approved!
                </p>
              )}

              {bookingResult.status === "Rejected" && (
                <p className="status-message">
                  Your booking request has been rejected.
                  Please contact the owner for more information.
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      {/* FOOTER */}
      <footer>
        <h3>Smart Shamiyana</h3>
        <p>Making event arrangements easier.</p>
        <p>© 2026 Smart Shamiyana Booking System</p>
      </footer>
    </div>
  );
}

export default CustomerPage;
