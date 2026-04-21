# 🎓 AI Smart Attendance System

A full-stack AI-powered attendance management system using **Face Recognition**, **MERN Stack**, and a **Python ML service**.

---

## 🏗️ System Architecture

```
Webcam → Python Face Recognition Service → Node.js/Express API → MongoDB → React Dashboard
```

---

## 📁 Project Structure

```
smart-attendance/
├── backend/                  # Node.js + Express API
│   ├── controllers/
│   │   ├── studentController.js
│   │   └── attendanceController.js
│   ├── models/
│   │   ├── Student.js
│   │   └── Attendance.js
│   ├── routes/
│   │   ├── studentRoutes.js
│   │   └── attendanceRoutes.js
│   ├── middleware/
│   │   └── upload.js
│   ├── .env
│   ├── package.json
│   └── server.js
│
├── frontend/                 # React + Vite + Tailwind CSS
│   ├── src/
│   │   ├── components/       # Reusable UI components
│   │   ├── pages/            # Route pages
│   │   ├── services/         # API calls
│   │   └── hooks/            # Custom React hooks
│   ├── .env
│   ├── package.json
│   └── vite.config.js
│
├── ml-service/               # Python Face Recognition
│   ├── face_recognition_service.py
│   ├── requirements.txt
│   └── README.md
│
└── README.md
```

---

## ⚡ Quick Start

### Prerequisites
- Node.js v18+
- Python 3.8+
- MongoDB (local or Atlas)
- Webcam

---

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your MongoDB URI
npm run dev
```

### 2. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

### 3. Python ML Service Setup

```bash
cd ml-service
python -m venv venv

# On macOS/Linux:
# source venv/bin/activate

# On Windows:
venv\Scripts\activate

pip install -r requirements.txt
python face_recognition_service.py
```

## to run r script
Rscript plumber_api.R


---

## 🔧 Environment Variables

### Backend `.env`
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/smart_attendance
JWT_SECRET=your_super_secret_key_here
NODE_ENV=development
FRONTEND_URL=http://localhost:5173
```

### Frontend `.env`
```env
VITE_API_URL=http://localhost:5000/api
```

---

## 📡 API Endpoints

### Students
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/students` | Get all students |
| POST | `/api/students` | Add new student |
| PUT | `/api/students/:id` | Update student |
| DELETE | `/api/students/:id` | Delete student |

### Attendance
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/attendance` | Get all attendance |
| GET | `/api/attendance/today` | Today's attendance |
| POST | `/api/attendance` | Mark attendance |
| GET | `/api/attendance/report/:studentId` | Student report |

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/login` | Admin login |

---

## 🤖 Face Recognition Flow

1. Python service starts and loads all student face encodings from the backend
2. Webcam opens and captures frames continuously
3. Detected faces are matched against known encodings
4. On match, a `POST /api/attendance` request is sent automatically
5. Dashboard updates in real-time

---

## 🔐 Default Admin Credentials
```
Email: admin@attendance.com
Password: admin123
```
> ⚠️ Change these in production!

---

## 🚀 Production Deployment

1. Set `NODE_ENV=production` in backend `.env`
2. Build frontend: `cd frontend && npm run build`
3. Serve frontend build from backend using `express.static`
4. Use PM2 for Node.js process management
5. Use systemd or supervisor for Python service

---

## 📦 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, Tailwind CSS, Recharts |
| Backend | Node.js, Express.js, JWT Auth |
| Database | MongoDB, Mongoose |
| ML Service | Python, OpenCV, face_recognition |
| File Upload | Multer |
