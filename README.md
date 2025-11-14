# Bus Tracking System

A real-time bus tracking application with separate interfaces for Admin, Driver, and Student users.

## Project Structure

```
Bus Tracking/
├── Backend/          # Node.js/Express backend server
│   ├── models/       # MongoDB models
│   ├── server.js     # Main server file
│   └── package.json  # Backend dependencies
└── Frontend/         # HTML/CSS/JavaScript frontend
    ├── index.html    # Admin login page
    ├── admin.html    # Admin dashboard
    ├── driver.html   # Driver login page
    ├── driver-dashboard.html  # Driver dashboard
    ├── student-login.html     # Student login page
    ├── student.html  # Student dashboard
    └── main.js       # Frontend API utilities
```

## Prerequisites

1. **Node.js** (v14 or higher)
2. **MongoDB** (running locally on port 27017)
3. **Web Browser** (Chrome, Firefox, Edge, etc.)

## Setup Instructions

### 1. Start MongoDB

Make sure MongoDB is running on your system:
- **Windows**: MongoDB should be running as a service, or start it manually
- **Mac/Linux**: Run `mongod` in terminal

MongoDB should be accessible at `mongodb://127.0.0.1:27017`

### 2. Install Backend Dependencies

```bash
cd Backend
npm install
```

### 3. Start the Backend Server

```bash
cd Backend
npm start
```

The server will start on **http://localhost:4000**

You should see:
```
MongoDB Connected
Server running on port 4000
```

### 4. Open the Frontend

1. Open the `Frontend` folder in your file explorer
2. Open `index.html` in your web browser
   - Or use a local server (recommended):
     ```bash
     # Using Python 3
     cd Frontend
     python -m http.server 8000
     
     # Then open http://localhost:8000 in your browser
     ```

## API Endpoints

The backend provides the following API endpoints:

### Authentication
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user

### Buses
- `GET /api/buses` - Get all buses
- `GET /api/buses/:id` - Get single bus
- `POST /api/buses` - Create bus (admin only)
- `PUT /api/buses/:id` - Update bus (admin only)
- `PUT /api/buses/:id/location` - Update bus location (admin/driver)
- `GET /api/buses/:busId/status` - Get bus status

### Routes
- `GET /api/routes` - Get all routes
- `POST /api/routes` - Create route (admin only)
- `POST /api/routes/:id/stops` - Add stop to route (admin only)
- `GET /api/routes/student/:id` - Get student's route
- `POST /api/routes/assign` - Assign student/driver to route (admin only)

### Users
- `GET /api/students/:id` - Get student info
- `GET /api/drivers/:id` - Get driver info
- `GET /api/admin/:id` - Get admin info

### Simulation
- `POST /api/admin/simulate/start` - Start bus simulation (admin only)

## Usage

### Creating Users

You can create users via the API or directly in MongoDB. To create a user via API:

```bash
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "password123",
    "role": "admin"
  }'
```

Roles: `admin`, `driver`, `student`

### Admin Workflow

1. Login at `index.html`
2. Create routes and stops
3. Create buses
4. Assign drivers to routes
5. Assign students to routes
6. Start simulation (optional)

### Driver Workflow

1. Login at `driver.html`
2. View assigned route and bus
3. Update current location as bus moves

### Student Workflow

1. Login at `student-login.html`
2. View assigned route
3. Track bus location in real-time

## Configuration

### Backend Port
Default: `4000`
Change in `Backend/server.js`:
```javascript
app.listen(4000, () => console.log("Server running on port 4000"));
```

### MongoDB Connection
Default: `mongodb://127.0.0.1:27017/bustracking`
Change in `Backend/server.js`:
```javascript
mongoose.connect("mongodb://127.0.0.1:27017/bustracking")
```

### Frontend API URL
Default: `http://localhost:4000/api`
Change in `Frontend/main.js`:
```javascript
const API = "http://localhost:4000/api";
```

## Troubleshooting

### Backend won't start
- Check if MongoDB is running
- Check if port 4000 is available
- Check Node.js version: `node --version`

### Frontend can't connect to backend
- Ensure backend is running on port 4000
- Check browser console for CORS errors
- Verify API URL in `Frontend/main.js`

### MongoDB connection errors
- Ensure MongoDB is installed and running
- Check MongoDB connection string
- Verify MongoDB is accessible at `127.0.0.1:27017`

## Notes

- All API endpoints (except register/login) require authentication via JWT token
- Tokens are stored in browser localStorage
- CORS is enabled for all origins (configure in production)
- Password hashing uses bcryptjs

