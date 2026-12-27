
from flask import Flask, request, jsonify
from flask_cors import CORS
from datetime import datetime, date

from database import get_connection, create_table

app = Flask(__name__)

CORS(app, resources={
    r"/api/*": {"origins": "http://localhost:5173"}
})

create_table()


# ---------------- HOME ----------------

@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "message": "Smart Shamiyana Booking System API is running!"
    })


@app.route("/api/health", methods=["GET"])
def health():
    return jsonify({
        "status": "healthy",
        "message": "Backend is working successfully"
    })


# ---------------- BOOKING MANAGEMENT ----------------

@app.route("/api/bookings", methods=["POST"])
def create_booking():
    data = request.get_json(silent=True)

    if not data:
        return jsonify({"error": "Please provide booking details"}), 400

    required_fields = [
        "customer_name", "phone", "event_date",
        "event_time", "location", "requirements"
    ]

    for field in required_fields:
        if not str(data.get(field, "")).strip():
            return jsonify({"error": f"{field} is required"}), 400

    phone = str(data["phone"]).strip()

    if not phone.isdigit() or len(phone) != 10:
        return jsonify({
            "error": "Enter a valid 10-digit phone number"
        }), 400

    try:
        event_date = datetime.strptime(
            data["event_date"], "%Y-%m-%d"
        ).date()

        if event_date < date.today():
            return jsonify({
                "error": "Event date cannot be in the past"
            }), 400
    except ValueError:
        return jsonify({"error": "Invalid event date format"}), 400

    connection = get_connection()

    cursor = connection.execute("""
        INSERT INTO bookings (
            customer_name, phone, event_date, event_time,
            location, requirements, is_emergency, status
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        data["customer_name"].strip(),
        phone,
        data["event_date"],
        data["event_time"],
        data["location"].strip(),
        data["requirements"].strip(),
        1 if data.get("is_emergency", False) else 0,
        "Pending"
    ))

    booking_id = cursor.lastrowid

    connection.execute("""
        INSERT INTO notifications (booking_id, message, notification_type)
        VALUES (?, ?, ?)
    """, (
        booking_id,
        f"New booking request received from {data['customer_name']}",
        "New Booking"
    ))

    connection.commit()
    connection.close()

    return jsonify({
        "message": "Booking submitted successfully!",
        "booking_id": booking_id,
        "status": "Pending"
    }), 201


@app.route("/api/bookings", methods=["GET"])
def get_bookings():
    connection = get_connection()

    bookings = connection.execute("""
        SELECT * FROM bookings
        ORDER BY event_date ASC, id DESC
    """).fetchall()

    connection.close()

    return jsonify([dict(booking) for booking in bookings]), 200


@app.route("/api/bookings/<int:booking_id>", methods=["GET"])
def get_booking_status(booking_id):
    connection = get_connection()

    booking = connection.execute("""
        SELECT * FROM bookings WHERE id = ?
    """, (booking_id,)).fetchone()

    connection.close()

    if booking is None:
        return jsonify({"error": "Booking ID not found"}), 404

    return jsonify(dict(booking)), 200


@app.route("/api/bookings/<int:booking_id>/status", methods=["PATCH"])
def update_booking_status(booking_id):
    data = request.get_json(silent=True)

    if not data or data.get("status") not in ["Approved", "Rejected"]:
        return jsonify({
            "error": "Status must be Approved or Rejected"
        }), 400

    connection = get_connection()

    cursor = connection.execute("""
        UPDATE bookings SET status = ? WHERE id = ?
    """, (data["status"], booking_id))

    if cursor.rowcount == 0:
        connection.close()
        return jsonify({"error": "Booking not found"}), 404

    connection.execute("""
        INSERT INTO notifications (booking_id, message, notification_type)
        VALUES (?, ?, ?)
    """, (
        booking_id,
        f"Booking #{booking_id} has been {data['status']}",
        "Booking Status"
    ))

    connection.commit()
    connection.close()

    return jsonify({
        "message": f"Booking {data['status']} successfully!",
        "booking_id": booking_id,
        "status": data["status"]
    }), 200


@app.route("/api/bookings/clear-history", methods=["DELETE"])
def clear_booking_history():
    connection = get_connection()

    cursor = connection.execute("""
        DELETE FROM bookings
        WHERE status IN ('Approved', 'Rejected')
    """)

    deleted_count = cursor.rowcount

    connection.commit()
    connection.close()

    return jsonify({
        "message": "Booking history cleared successfully!",
        "deleted_count": deleted_count,
        "pending_bookings_preserved": True
    }), 200


@app.route("/api/bookings/<int:booking_id>", methods=["DELETE"])
def delete_booking(booking_id):
    connection = get_connection()

    cursor = connection.execute("""
        DELETE FROM bookings
        WHERE id = ?
        AND status IN ('Approved', 'Rejected')
    """, (booking_id,))

    deleted_count = cursor.rowcount

    connection.commit()
    connection.close()

    if deleted_count == 0:
        return jsonify({
            "error": "Booking not found or cannot delete a Pending booking"
        }), 404

    return jsonify({
        "message": "Booking deleted successfully!",
        "booking_id": booking_id
    }), 200


# ---------------- 1. AVAILABILITY CALENDAR ----------------

@app.route("/api/calendar", methods=["GET"])
def get_calendar():
    connection = get_connection()

    bookings = connection.execute("""
        SELECT id, customer_name, event_date, event_time,
               location, status, is_emergency
        FROM bookings
        WHERE status != 'Rejected'
        ORDER BY event_date ASC
    """).fetchall()

    connection.close()

    return jsonify([dict(booking) for booking in bookings]), 200


# ---------------- 2. INVENTORY MANAGEMENT ----------------

@app.route("/api/inventory", methods=["GET"])
def get_inventory():
    connection = get_connection()

    items = connection.execute("""
        SELECT * FROM inventory ORDER BY item_name ASC
    """).fetchall()

    connection.close()

    return jsonify([dict(item) for item in items]), 200


@app.route("/api/inventory", methods=["POST"])
def add_inventory():
    data = request.get_json(silent=True) or {}

    item_name = str(data.get("item_name", "")).strip()

    if not item_name:
        return jsonify({"error": "Item name is required"}), 400

    try:
        total = int(data.get("total_quantity", 0))
        available = int(data.get("available_quantity", total))
    except (ValueError, TypeError):
        return jsonify({"error": "Quantities must be whole numbers"}), 400

    if total < 0 or available < 0 or available > total:
        return jsonify({
            "error": "Enter valid quantities. Available cannot exceed total."
        }), 400

    connection = get_connection()

    try:
        cursor = connection.execute("""
            INSERT INTO inventory (item_name, total_quantity, available_quantity)
            VALUES (?, ?, ?)
        """, (item_name, total, available))

        item_id = cursor.lastrowid
        connection.commit()
    except Exception:
        connection.close()
        return jsonify({"error": "Item already exists or could not be added"}), 409

    connection.close()

    return jsonify({
        "message": "Inventory item added successfully",
        "id": item_id
    }), 201


@app.route("/api/inventory/<int:item_id>", methods=["PATCH"])
def update_inventory(item_id):
    data = request.get_json(silent=True) or {}

    try:
        total = int(data["total_quantity"])
        available = int(data["available_quantity"])
    except (KeyError, ValueError, TypeError):
        return jsonify({"error": "Enter valid total and available quantities"}), 400

    if total < 0 or available < 0 or available > total:
        return jsonify({"error": "Invalid inventory quantities"}), 400

    connection = get_connection()

    cursor = connection.execute("""
        UPDATE inventory
        SET total_quantity = ?,
            available_quantity = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
    """, (total, available, item_id))

    connection.commit()
    connection.close()

    if cursor.rowcount == 0:
        return jsonify({"error": "Inventory item not found"}), 404

    return jsonify({"message": "Inventory updated successfully"}), 200


@app.route("/api/inventory/<int:item_id>", methods=["DELETE"])
def delete_inventory(item_id):
    connection = get_connection()

    cursor = connection.execute("""
        DELETE FROM inventory WHERE id = ?
    """, (item_id,))

    connection.commit()
    connection.close()

    if cursor.rowcount == 0:
        return jsonify({"error": "Inventory item not found"}), 404

    return jsonify({"message": "Inventory item deleted successfully"}), 200


# ---------------- 3. PAYMENT TRACKING ----------------

@app.route("/api/payments", methods=["GET"])
def get_payments():
    connection = get_connection()

    payments = connection.execute("""
        SELECT p.*, b.customer_name, b.phone, b.event_date
        FROM payments p
        JOIN bookings b ON p.booking_id = b.id
        ORDER BY p.id DESC
    """).fetchall()

    connection.close()

    return jsonify([dict(payment) for payment in payments]), 200


@app.route("/api/payments/<int:booking_id>", methods=["GET"])
def get_booking_payment(booking_id):
    connection = get_connection()

    payment = connection.execute("""
        SELECT * FROM payments WHERE booking_id = ?
        ORDER BY id DESC LIMIT 1
    """, (booking_id,)).fetchone()

    connection.close()

    if payment is None:
        return jsonify({"error": "Payment record not found"}), 404

    return jsonify(dict(payment)), 200


@app.route("/api/payments", methods=["POST"])
def save_payment():
    data = request.get_json(silent=True) or {}

    try:
        booking_id = int(data["booking_id"])
        total = float(data["total_amount"])
        advance = float(data.get("advance_amount", 0))
        paid = float(data.get("paid_amount", advance))
    except (KeyError, ValueError, TypeError):
        return jsonify({"error": "Enter valid payment details"}), 400

    if total < 0 or advance < 0 or paid < 0:
        return jsonify({"error": "Amounts cannot be negative"}), 400

    if advance > paid or paid > total:
        return jsonify({
            "error": "Advance cannot exceed paid amount, and paid cannot exceed total"
        }), 400

    connection = get_connection()

    booking = connection.execute("""
        SELECT id FROM bookings WHERE id = ?
    """, (booking_id,)).fetchone()

    if booking is None:
        connection.close()
        return jsonify({"error": "Booking not found"}), 404

    existing = connection.execute("""
        SELECT id FROM payments WHERE booking_id = ?
        ORDER BY id DESC LIMIT 1
    """, (booking_id,)).fetchone()

    payment_method = str(data.get("payment_method", "Cash")).strip() or "Cash"

    if existing:
        connection.execute("""
            UPDATE payments
            SET total_amount = ?, advance_amount = ?,
                paid_amount = ?, payment_method = ?,
                payment_date = CURRENT_TIMESTAMP
            WHERE id = ?
        """, (total, advance, paid, payment_method, existing["id"]))
    else:
        connection.execute("""
            INSERT INTO payments (
                booking_id, total_amount, advance_amount,
                paid_amount, payment_method
            )
            VALUES (?, ?, ?, ?, ?)
        """, (booking_id, total, advance, paid, payment_method))

    connection.commit()
    connection.close()

    return jsonify({
        "message": "Payment details saved successfully",
        "booking_id": booking_id,
        "total_amount": total,
        "advance_amount": advance,
        "paid_amount": paid,
        "balance_amount": total - paid
    }), 200


# ---------------- 4. NOTIFICATIONS ----------------

@app.route("/api/notifications", methods=["GET"])
def get_notifications():
    connection = get_connection()

    notifications = connection.execute("""
        SELECT * FROM notifications ORDER BY id DESC
    """).fetchall()

    connection.close()

    return jsonify([dict(item) for item in notifications]), 200


@app.route("/api/notifications/<int:notification_id>/read", methods=["PATCH"])
def mark_notification_read(notification_id):
    connection = get_connection()

    cursor = connection.execute("""
        UPDATE notifications SET is_read = 1 WHERE id = ?
    """, (notification_id,))

    connection.commit()
    connection.close()

    if cursor.rowcount == 0:
        return jsonify({"error": "Notification not found"}), 404

    return jsonify({"message": "Notification marked as read"}), 200


@app.route("/api/notifications/read-all", methods=["PATCH"])
def mark_all_notifications_read():
    connection = get_connection()

    connection.execute("""
        UPDATE notifications SET is_read = 1
    """)

    connection.commit()
    connection.close()

    return jsonify({"message": "All notifications marked as read"}), 200


# ---------------- 5. REPORTS AND ANALYTICS ----------------

@app.route("/api/reports", methods=["GET"])
def get_reports():
    connection = get_connection()

    booking_stats = connection.execute("""
        SELECT
            COUNT(*) AS total_bookings,
            SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) AS pending,
            SUM(CASE WHEN status = 'Approved' THEN 1 ELSE 0 END) AS approved,
            SUM(CASE WHEN status = 'Rejected' THEN 1 ELSE 0 END) AS rejected,
            SUM(CASE WHEN is_emergency = 1 THEN 1 ELSE 0 END) AS emergency
        FROM bookings
    """).fetchone()

    payment_stats = connection.execute("""
        SELECT
            COALESCE(SUM(total_amount), 0) AS total_booking_value,
            COALESCE(SUM(paid_amount), 0) AS total_received,
            COALESCE(SUM(total_amount - paid_amount), 0) AS total_balance
        FROM payments
    """).fetchone()

    monthly = connection.execute("""
        SELECT
            strftime('%Y-%m', b.event_date) AS month,
            COUNT(b.id) AS bookings,
            COALESCE(SUM(p.paid_amount), 0) AS received
        FROM bookings b
        LEFT JOIN payments p ON b.id = p.booking_id
        GROUP BY strftime('%Y-%m', b.event_date)
        ORDER BY month DESC
    """).fetchall()

    connection.close()

    return jsonify({
        "bookings": dict(booking_stats),
        "payments": dict(payment_stats),
        "monthly": [dict(row) for row in monthly]
    }), 200


# ---------------- 6. BOOKING RECEIPT ----------------

@app.route("/api/bookings/<int:booking_id>/receipt", methods=["GET"])
def get_booking_receipt(booking_id):
    connection = get_connection()

    booking = connection.execute("""
        SELECT * FROM bookings WHERE id = ?
    """, (booking_id,)).fetchone()

    if booking is None:
        connection.close()
        return jsonify({"error": "Booking not found"}), 404

    payment = connection.execute("""
        SELECT * FROM payments
        WHERE booking_id = ?
        ORDER BY id DESC LIMIT 1
    """, (booking_id,)).fetchone()

    connection.close()

    payment_data = dict(payment) if payment else {
        "total_amount": 0,
        "advance_amount": 0,
        "paid_amount": 0,
        "payment_method": "Not recorded"
    }

    payment_data["balance_amount"] = (
        payment_data["total_amount"] - payment_data["paid_amount"]
    )

    return jsonify({
        "booking": dict(booking),
        "payment": payment_data,
        "receipt_generated_at": datetime.now().isoformat()
    }), 200


# ---------------- RUN APPLICATION ----------------

if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )
