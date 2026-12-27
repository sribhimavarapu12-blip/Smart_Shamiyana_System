
import { useEffect, useMemo, useState } from "react";
import "./OwnerDashboard.css";

const API = "https://smart-shamiyana-backend.onrender.com";

const readStorage = (key, fallback = []) => {
  try {
    return JSON.parse(localStorage.getItem(key)) || fallback;
  } catch {
    return fallback;
  }
};

function OwnerDashboard() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [activeTab, setActiveTab] = useState("Overview");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [busyId, setBusyId] = useState(null);

  const [inventory, setInventory] = useState(() =>
    readStorage("shamiyana_inventory")
  );
  const [payments, setPayments] = useState(() =>
    readStorage("shamiyana_payments")
  );

  const [itemName, setItemName] = useState("");
  const [itemQuantity, setItemQuantity] = useState("");
  const [itemPrice, setItemPrice] = useState("");

  const [paymentBooking, setPaymentBooking] = useState("");
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentNote, setPaymentNote] = useState("");

  const [selectedReceipt, setSelectedReceipt] = useState("");
  const [calendarDate, setCalendarDate] = useState(new Date());

  const [notifications, setNotifications] = useState(() =>
    readStorage("shamiyana_notifications")
  );

  useEffect(() => {
    localStorage.setItem("shamiyana_inventory", JSON.stringify(inventory));
  }, [inventory]);

  useEffect(() => {
    localStorage.setItem("shamiyana_payments", JSON.stringify(payments));
  }, [payments]);

  useEffect(() => {
    localStorage.setItem(
      "shamiyana_notifications",
      JSON.stringify(notifications)
    );
  }, [notifications]);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API}/api/bookings`);
      if (!response.ok) throw new Error("Unable to load bookings.");

      const data = await response.json();
      setBookings(Array.isArray(data) ? data : data.bookings || []);
    } catch (err) {
      setError(err.message || "Backend connection failed.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const pending = bookings.filter((b) => b.status === "Pending").length;
  const approved = bookings.filter((b) => b.status === "Approved").length;
  const rejected = bookings.filter((b) => b.status === "Rejected").length;
  const emergency = bookings.filter(
    (b) => b.is_emergency === true || b.is_emergency === 1
  ).length;

  const filteredBookings = useMemo(() => {
    return bookings.filter((booking) => {
      const search = searchTerm.toLowerCase();

      const matchesSearch =
        String(booking.customer_name || "").toLowerCase().includes(search) ||
        String(booking.phone || "").includes(search) ||
        String(booking.id || "").includes(search);

      const isEmergency =
        booking.is_emergency === true || booking.is_emergency === 1;

      const matchesFilter =
        statusFilter === "All" ||
        booking.status === statusFilter ||
        (statusFilter === "Emergency" && isEmergency);

      return matchesSearch && matchesFilter;
    });
  }, [bookings, searchTerm, statusFilter]);

  const updateStatus = async (id, status) => {
    try {
      setBusyId(id);

      const response = await fetch(`${API}/api/bookings/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Status update failed.");

      setBookings((previous) =>
        previous.map((b) => (b.id === id ? { ...b, status } : b))
      );

      setNotifications((previous) => [
        {
          id: Date.now(),
          message: `Booking #${id} was marked ${status}.`,
          date: new Date().toLocaleString(),
          read: false,
        },
        ...previous,
      ]);
    } catch (err) {
      alert(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const deleteBooking = async (id, status) => {
    if (!["Approved", "Rejected"].includes(status)) {
      alert("Pending bookings cannot be deleted.");
      return;
    }

    if (!window.confirm(`Delete booking #${id}?`)) return;

    try {
      setBusyId(id);

      const response = await fetch(`${API}/api/bookings/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Delete failed.");

      setBookings((previous) => previous.filter((b) => b.id !== id));
    } catch (err) {
      alert(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const clearHistory = async () => {
    if (!window.confirm("Clear all Approved and Rejected booking history?")) {
      return;
    }

    try {
      const response = await fetch(`${API}/api/bookings/clear-history`, {
        method: "DELETE",
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Clear history failed.");

      setBookings((previous) =>
        previous.filter(
          (b) => !["Approved", "Rejected"].includes(b.status)
        )
      );
    } catch (err) {
      alert(err.message);
    }
  };

  const addInventoryItem = (event) => {
    event.preventDefault();

    if (!itemName.trim() || Number(itemQuantity) < 0) {
      alert("Enter valid item details.");
      return;
    }

    setInventory((previous) => [
      ...previous,
      {
        id: Date.now(),
        name: itemName.trim(),
        quantity: Number(itemQuantity),
        price: Number(itemPrice) || 0,
      },
    ]);

    setItemName("");
    setItemQuantity("");
    setItemPrice("");
  };

  const deleteInventoryItem = (id) => {
    if (!window.confirm("Delete this inventory item?")) return;
    setInventory((previous) => previous.filter((item) => item.id !== id));
  };

  const addPayment = (event) => {
    event.preventDefault();

    if (!paymentBooking || Number(paymentAmount) <= 0) {
      alert("Select a booking and enter a valid payment amount.");
      return;
    }

    setPayments((previous) => [
      ...previous,
      {
        id: Date.now(),
        bookingId: paymentBooking,
        amount: Number(paymentAmount),
        note: paymentNote,
        date: new Date().toLocaleDateString(),
      },
    ]);

    setPaymentAmount("");
    setPaymentNote("");
  };

  const getPaidAmount = (bookingId) =>
    payments
      .filter((p) => String(p.bookingId) === String(bookingId))
      .reduce((total, p) => total + Number(p.amount), 0);

  const totalPayments = payments.reduce(
    (total, p) => total + Number(p.amount),
    0
  );

  const month = calendarDate.getMonth();
  const year = calendarDate.getFullYear();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const calendarCells = [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const getBookingsForDay = (day) => {
    const date = `${year}-${String(month + 1).padStart(2, "0")}-${String(
      day
    ).padStart(2, "0")}`;

    return bookings.filter((b) => String(b.event_date || "").slice(0, 10) === date);
  };

  const markAllRead = () => {
    setNotifications((previous) =>
      previous.map((item) => ({ ...item, read: true }))
    );
  };

  const receiptBooking = bookings.find(
    (b) => String(b.id) === String(selectedReceipt)
  );

  const formatCurrency = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN")}`;

  const renderBookingCard = (booking) => {
    const isEmergency =
      booking.is_emergency === true || booking.is_emergency === 1;

    return (
      <div
        className={`owner-booking-card ${isEmergency ? "emergency-card" : ""}`}
        key={booking.id}
      >
        <div className="booking-card-top">
          <div>
            <h3>{booking.customer_name}</h3>
            <p>Booking ID: #{booking.id}</p>
          </div>
          <span className={`status-badge ${booking.status?.toLowerCase()}`}>
            {booking.status}
          </span>
        </div>

        {isEmergency && <p className="emergency-label">⚡ Emergency Booking</p>}

        <div className="booking-details">
          <p><strong>Phone:</strong> {booking.phone}</p>
          <p><strong>Event Date:</strong> {booking.event_date}</p>
          <p><strong>Event Time:</strong> {booking.event_time}</p>
          <p><strong>Location:</strong> {booking.location}</p>
          <p><strong>Requirements:</strong> {booking.requirements || "Not specified"}</p>
        </div>

        <div className="status-actions">
          {booking.status === "Pending" && (
            <>
              <button
                className="approve-button"
                disabled={busyId === booking.id}
                onClick={() => updateStatus(booking.id, "Approved")}
              >
                Approve
              </button>
              <button
                className="reject-button"
                disabled={busyId === booking.id}
                onClick={() => updateStatus(booking.id, "Rejected")}
              >
                Reject
              </button>
            </>
          )}

          {["Approved", "Rejected"].includes(booking.status) && (
            <button
              className="delete-button"
              disabled={busyId === booking.id}
              onClick={() => deleteBooking(booking.id, booking.status)}
            >
              Delete Booking
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div>
          <h1>Smart Shamiyana</h1>
          <p>Owner Management Dashboard</p>
        </div>
        <button className="secondary-button" onClick={fetchBookings}>
          ↻ Refresh
        </button>
      </header>

      <main className="dashboard-main">
        <div className="dashboard-welcome">
          <div>
            <h2>Welcome, Owner!</h2>
            <p>Manage your bookings and business activities.</p>
          </div>
          <span className="dashboard-date">
            {new Date().toLocaleDateString("en-IN", {
              day: "numeric",
              month: "long",
              year: "numeric",
            })}
          </span>
        </div>

        <nav className="dashboard-nav">
          {[
            "Overview",
            "Bookings",
            "Calendar",
            "Inventory",
            "Payments",
            "Notifications",
            "Reports",
            "Receipt",
          ].map((tab) => (
            <button
              key={tab}
              className={activeTab === tab ? "primary-button" : "secondary-button"}
              onClick={() => setActiveTab(tab)}
            >
              {tab}
              {tab === "Notifications" &&
                notifications.filter((n) => !n.read).length > 0 && (
                  <span className="nav-count">
                    {notifications.filter((n) => !n.read).length}
                  </span>
                )}
            </button>
          ))}
        </nav>

        {error && <p className="error-message">{error}</p>}
        {loading && <p>Loading bookings...</p>}

        {!loading && activeTab === "Overview" && (
          <>
            <div className="stats-grid">
              <div className="stat-card">
                <h3>Total Bookings</h3>
                <p>{bookings.length}</p>
              </div>
              <div className="stat-card pending">
                <h3>Pending</h3>
                <p>{pending}</p>
              </div>
              <div className="stat-card approved">
                <h3>Approved</h3>
                <p>{approved}</p>
              </div>
              <div className="stat-card emergency">
                <h3>Emergency</h3>
                <p>{emergency}</p>
              </div>
            </div>

            <section className="bookings-section">
              <div className="section-heading-row">
                <h2>Recent Bookings</h2>
                <button
                  className="secondary-button"
                  onClick={() => setActiveTab("Bookings")}
                >
                  View All
                </button>
              </div>
              <div className="booking-list">
                {bookings.length === 0 ? (
                  <p className="empty-message">No bookings available.</p>
                ) : (
                  [...bookings].slice(-3).reverse().map(renderBookingCard)
                )}
              </div>
            </section>
          </>
        )}

        {!loading && activeTab === "Bookings" && (
          <section className="bookings-section">
            <div className="section-heading-row">
              <h2>Customer Bookings</h2>
              <button className="clear-history-button" onClick={clearHistory}>
                Clear History
              </button>
            </div>

            <div className="dashboard-controls">
              <input
                className="booking-search"
                placeholder="Search name, phone or booking ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />

              <select
                className="booking-filter"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option>All</option>
                <option>Pending</option>
                <option>Approved</option>
                <option>Rejected</option>
                <option>Emergency</option>
              </select>
            </div>

            <div className="booking-list">
              {filteredBookings.length === 0 ? (
                <p className="empty-message">No matching bookings found.</p>
              ) : (
                filteredBookings.map(renderBookingCard)
              )}
            </div>
          </section>
        )}

        {!loading && activeTab === "Calendar" && (
          <section className="bookings-section">
            <div className="calendar-controls">
              <button
                className="secondary-button"
                onClick={() =>
                  setCalendarDate(new Date(year, month - 1, 1))
                }
              >
                ← Previous
              </button>
              <h2>
                {calendarDate.toLocaleDateString("en-IN", {
                  month: "long",
                  year: "numeric",
                })}
              </h2>
              <button
                className="secondary-button"
                onClick={() =>
                  setCalendarDate(new Date(year, month + 1, 1))
                }
              >
                Next →
              </button>
            </div>

            <div className="calendar-grid">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                <div className="calendar-weekday" key={day}>{day}</div>
              ))}

              {calendarCells.map((day, index) => (
                <div className="calendar-day" key={index}>
                  {day && (
                    <>
                      <strong>{day}</strong>
                      {getBookingsForDay(day).map((b) => (
                        <div className="calendar-event" key={b.id}>
                          #{b.id} {b.customer_name}
                        </div>
                      ))}
                    </>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {activeTab === "Inventory" && (
          <section className="bookings-section">
            <h2>Inventory Management</h2>
            <p>Add and manage your shamiyana materials and quantities.</p>

            <form className="feature-form" onSubmit={addInventoryItem}>
              <input
                placeholder="Item name"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                required
              />
              <input
                type="number"
                min="0"
                placeholder="Quantity"
                value={itemQuantity}
                onChange={(e) => setItemQuantity(e.target.value)}
                required
              />
              <input
                type="number"
                min="0"
                placeholder="Price per item (₹)"
                value={itemPrice}
                onChange={(e) => setItemPrice(e.target.value)}
              />
              <button className="primary-button" type="submit">
                Add Item
              </button>
            </form>

            <div className="table-wrapper">
              <table className="feature-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Quantity</th>
                    <th>Price</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {inventory.map((item) => (
                    <tr key={item.id}>
                      <td>{item.name}</td>
                      <td>{item.quantity}</td>
                      <td>{formatCurrency(item.price)}</td>
                      <td>
                        <button
                          className="delete-button"
                          onClick={() => deleteInventoryItem(item.id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {inventory.length === 0 && (
                <p className="empty-message">No inventory items added yet.</p>
              )}
            </div>
          </section>
        )}

        {activeTab === "Payments" && (
          <section className="bookings-section">
            <h2>Payment Tracking</h2>
            <div className="report-summary">
              <div className="stat-card approved">
                <h3>Total Payments Recorded</h3>
                <p>{formatCurrency(totalPayments)}</p>
              </div>
            </div>

            <form className="feature-form" onSubmit={addPayment}>
              <select
                value={paymentBooking}
                onChange={(e) => setPaymentBooking(e.target.value)}
                required
              >
                <option value="">Select booking</option>
                {bookings.map((b) => (
                  <option key={b.id} value={b.id}>
                    #{b.id} - {b.customer_name}
                  </option>
                ))}
              </select>

              <input
                type="number"
                min="1"
                placeholder="Amount received (₹)"
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
                required
              />

              <input
                placeholder="Payment note (optional)"
                value={paymentNote}
                onChange={(e) => setPaymentNote(e.target.value)}
              />

              <button className="primary-button" type="submit">
                Record Payment
              </button>
            </form>

            <div className="table-wrapper">
              <table className="feature-table">
                <thead>
                  <tr>
                    <th>Booking ID</th>
                    <th>Customer</th>
                    <th>Amount Received</th>
                    <th>Date</th>
                    <th>Note</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td>#{p.bookingId}</td>
                      <td>
                        {bookings.find(
                          (b) => String(b.id) === String(p.bookingId)
                        )?.customer_name || "Customer"}
                      </td>
                      <td>{formatCurrency(p.amount)}</td>
                      <td>{p.date}</td>
                      <td>{p.note || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {payments.length === 0 && (
                <p className="empty-message">No payments recorded yet.</p>
              )}
            </div>
          </section>
        )}

        {activeTab === "Notifications" && (
          <section className="bookings-section">
            <div className="section-heading-row">
              <h2>Notifications</h2>
              <button className="secondary-button" onClick={markAllRead}>
                Mark All as Read
              </button>
            </div>

            <div className="notification-list">
              {notifications.length === 0 ? (
                <p className="empty-message">No notifications yet.</p>
              ) : (
                notifications.map((n) => (
                  <div
                    className={`notification-card ${n.read ? "read" : "unread"}`}
                    key={n.id}
                  >
                    <p>{n.message}</p>
                    <small>{n.date}</small>
                  </div>
                ))
              )}
            </div>
            <p className="empty-message">
              These are dashboard notifications only. No SMS or WhatsApp messages are sent automatically.
            </p>
          </section>
        )}

        {activeTab === "Reports" && (
          <section className="bookings-section">
            <h2>Business Reports</h2>
            <div className="report-summary">
              <div className="stat-card">
                <h3>Total Bookings</h3>
                <p>{bookings.length}</p>
              </div>
              <div className="stat-card pending">
                <h3>Pending</h3>
                <p>{pending}</p>
              </div>
              <div className="stat-card approved">
                <h3>Approved</h3>
                <p>{approved}</p>
              </div>
              <div className="stat-card">
                <h3>Rejected</h3>
                <p>{rejected}</p>
              </div>
              <div className="stat-card">
                <h3>Payments Recorded</h3>
                <p>{formatCurrency(totalPayments)}</p>
              </div>
              <div className="stat-card">
                <h3>Inventory Items</h3>
                <p>{inventory.length}</p>
              </div>
            </div>
            <button className="primary-button" onClick={() => window.print()}>
              Print Report
            </button>
          </section>
        )}

        {activeTab === "Receipt" && (
          <section className="bookings-section">
            <h2>Booking Receipt</h2>
            <div className="receipt-selector">
              <select
                value={selectedReceipt}
                onChange={(e) => setSelectedReceipt(e.target.value)}
              >
                <option value="">Select a booking</option>
                {bookings.map((b) => (
                  <option key={b.id} value={b.id}>
                    #{b.id} - {b.customer_name}
                  </option>
                ))}
              </select>
            </div>

            {receiptBooking && (
              <div className="receipt-paper">
                <div className="receipt-content">
                  <h2>SMART SHAMIYANA</h2>
                  <h3>Booking Details</h3>
                  <hr />
                  <p><strong>Booking ID:</strong> #{receiptBooking.id}</p>
                  <p><strong>Customer:</strong> {receiptBooking.customer_name}</p>
                  <p><strong>Phone:</strong> {receiptBooking.phone}</p>
                  <p><strong>Event Date:</strong> {receiptBooking.event_date}</p>
                  <p><strong>Event Time:</strong> {receiptBooking.event_time}</p>
                  <p><strong>Location:</strong> {receiptBooking.location}</p>
                  <p><strong>Requirements:</strong> {receiptBooking.requirements || "-"}</p>
                  <p><strong>Status:</strong> {receiptBooking.status}</p>
                  <p><strong>Payments Recorded:</strong> {formatCurrency(getPaidAmount(receiptBooking.id))}</p>
                  <hr />
                  <p className="receipt-thanks">Thank you for choosing Smart Shamiyana!</p>
                  <p>This is a booking details receipt, not a payment invoice.</p>
                </div>
                <button className="primary-button no-print" onClick={() => window.print()}>
                  Print Receipt
                </button>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

export default OwnerDashboard;
