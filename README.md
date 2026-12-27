# Smart Shamiyana Booking & Management System

## Live Demo

**Frontend:** https://smart-shamiyana-system.vercel.app/

**Backend API:** https://smart-shamiyana-backend.onrender.com/

**GitHub Repository:** https://github.com/sribhimavarapu12-blip/Smart_Shamiyana_System

## Project Overview

Smart Shamiyana is a web-based booking and management application designed to simplify customer bookings and help shamiyana business owners manage their daily operations.

## Problem Statement

Shamiyana owners often face difficulties handling last-minute booking requests, arranging materials, workers, and transportation within limited time.

## Proposed Solution

This application provides a digital platform where customers can submit booking requests and owners can manage bookings through a centralized dashboard.

## Features

- Customer online booking
- Owner dashboard
- Approve and reject booking requests
- Booking status tracking using Booking ID
- Emergency booking identification
- Booking calendar
- Inventory management
- Payment tracking
- Internal notifications
- Booking reports and printable receipts
- Booking history management

## Technologies Used

| Technology | Purpose |
|---|---|
| React.js | Frontend |
| JavaScript | Application logic |
| CSS | User interface styling |
| Python Flask | Backend API |
| SQLite | Database |
| LocalStorage | Client-side data storage |
| Vercel | Frontend deployment |
| Render | Backend deployment |

## Project Structure

```text
Smart_Shamiyana_System/
├── backend/
│   ├── app.py
│   ├── database.py
│   └── requirements.txt
├── frontend/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── index.html
├── .gitignore
└── README.md
```

## Application Screenshots

### Customer Booking Page

![Customer Booking](screenshots/Customer%20Booking-1.png)

![Customer Booking Details](screenshots/Customer%20Booking-2.png)

### Booking Status Page

![Booking Status](screenshots/Bokking%20Status.png)

### Owner Dashboard

![Owner Dashboard](screenshots/Owner%20Dashboard-1.png)

![Owner Dashboard Details](screenshots/Owner%20Dashboard-2.png)
## How to Run Locally

### 1. Clone the Repository

```bash
git clone https://github.com/sribhimavarapu12-blip/Smart_Shamiyana_System.git
cd Smart_Shamiyana_System
```

### 2. Backend Setup

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment on Windows:

```powershell
.venv\Scripts\Activate.ps1
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Start the backend:

```bash
python app.py
```

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend
npm install
```

Create a `.env` file inside the frontend folder:

```env
VITE_API_URL=http://127.0.0.1:5000
```

Start the frontend:

```bash
npm run dev
```

Open the frontend URL displayed in the terminal.

## Future Enhancements

- WhatsApp notifications
- Online payment integration
- Cloud-based inventory and payment storage
- Worker availability management

## Project Status

Developed as a practical business problem-solving project and deployed for demonstration.

## Author

Developed as a Smart Shamiyana Booking & Management System project.
