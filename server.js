// server.js
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

// MODELS
const User = require("./models/user");
const Bus = require("./models/bus");
const Route = require("./models/route");
const Allocation = require("./models/allocation");
const Log = require("./models/log");

const app = express();
app.use(cors());
app.use(express.json());

const SECRET = "hackathon_secret"; // change later

// -------------------- AUTH MIDDLEWARE --------------------
function auth(roles = []) {
    return async (req, res, next) => {
        try {
            const token = req.headers.authorization?.split(" ")[1];
            if (!token) return res.status(401).json({ error: "No token" });

            const data = jwt.verify(token, SECRET);
            req.user = await User.findById(data.id);

            if (!req.user) return res.status(401).json({ error: "Invalid" });
            if (roles.length && !roles.includes(req.user.role))
                return res.status(403).json({ error: "Forbidden" });

            next();
        } catch {
            return res.status(401).json({ error: "Unauthorized" });
        }
    };
}

// -------------------- AUTH APIS --------------------
app.post("/api/auth/register", async (req, res) => {
    try {
        const { name, email, password, role } = req.body;

        const passwordHash = await bcrypt.hash(password, 10);
        const user = await User.create({
            name,
            email,
            passwordHash,
            role,
        });

        res.json({ success: true, id: user._id });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.post("/api/auth/login", async (req, res) => {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ error: "Invalid credentials" });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(400).json({ error: "Wrong password" });

    const token = jwt.sign({ id: user._id, role: user.role }, SECRET);
    res.json({ token, role: user.role, id: user._id, name: user.name });
});

// -------------------- BUS APIS --------------------
app.post("/api/buses", auth(["admin"]), async (req, res) => {
    const { busNumber, capacity } = req.body;

    const bus = await Bus.create({
        busNumber,
        capacity,
        currentStopIndex: 0,
    });

    res.json(bus);
});

app.get("/api/buses", auth(), async (req, res) => {
    const data = await Bus.find();
    res.json(data);
});

app.get("/api/buses/:id", auth(), async (req, res) => {
    try {
        const bus = await Bus.findById(req.params.id);
        if (!bus) return res.status(404).json({ error: "Bus not found" });
        res.json(bus);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.put("/api/buses/:id", auth(["admin"]), async (req, res) => {
    try {
        const { capacity, busNumber, routeId, driverId } = req.body;
        const bus = await Bus.findById(req.params.id);
        if (!bus) return res.status(404).json({ error: "Bus not found" });

        if (capacity !== undefined) bus.capacity = capacity;
        if (busNumber !== undefined) bus.busNumber = busNumber;
        if (routeId !== undefined) bus.routeId = routeId;
        if (driverId !== undefined) bus.driverId = driverId;

        await bus.save();
        res.json(bus);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// -------------------- ROUTE APIS --------------------
// ADD STOP TO EXISTING ROUTE
app.put("/api/routes/:routeId/addStop", auth(["admin"]), async (req, res) => {
    try {
        const { stopName } = req.body;

        const route = await Route.findById(req.params.routeId);
        if (!route) return res.status(404).json({ error: "Route not found" });

        route.stops.push(stopName);
        await route.save();

        res.json({ success: true, route });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});



// -------------------- ASSIGN STUDENT/DRIVER --------------------
app.post("/api/routes/assign", auth(["admin"]), async (req, res) => {
    try {
        const { studentId, driverId, routeId, assignedStop } = req.body;

        // Handle student assignment
        if (studentId && routeId) {
            const alloc = await Allocation.create({
                studentId,
                routeId,
                assignedStop,
            });
            return res.json(alloc);
        }

        // Handle driver assignment to bus
        if (driverId && routeId) {
            // Find a bus for this route or create one
            let bus = await Bus.findOne({ routeId });
            if (!bus) {
                // Create a default bus if none exists
                bus = await Bus.create({
                    busNumber: `BUS-${routeId.slice(-4)}`,
                    capacity: 40,
                    routeId,
                    driverId,
                    currentStopIndex: 0,
                });
            } else {
                bus.driverId = driverId;
                await bus.save();
            }
            return res.json({ success: true, bus });
        }

        res.status(400).json({ error: "Missing required fields" });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// -------------------- STUDENT: GET MY ROUTE --------------------
app.get("/api/routes/student/:id", auth(), async (req, res) => {
    const studentId = req.params.id;

    const allocation = await Allocation.findOne({ studentId })
        .populate("routeId");

    if (!allocation)
        return res.status(404).json({ error: "No route assigned" });

    res.json(allocation);
});

// -------------------- UPDATE BUS LOCATION --------------------
app.put("/api/buses/:id/location", auth(["admin", "driver"]), async (req, res) => {
    try {
        const bus = await Bus.findById(req.params.id);
        if (!bus) return res.status(404).json({ error: "Bus not found" });

        if (!bus.routeId) {
            return res.status(400).json({ error: "Bus has no route assigned" });
        }

        const route = await Route.findById(bus.routeId);
        if (!route) {
            return res.status(404).json({ error: "Route not found" });
        }

        // Handle both currentStopIndex (number) and currentStop (string name)
        if (req.body.currentStopIndex !== undefined) {
            bus.currentStopIndex = req.body.currentStopIndex;
        } else if (req.body.currentStop) {
            // Find the index of the stop by name
            const stopIndex = route.stops.indexOf(req.body.currentStop);
            if (stopIndex === -1) {
                return res.status(400).json({ error: "Stop not found in route" });
            }
            bus.currentStopIndex = stopIndex;
        } else {
            return res.status(400).json({ error: "Missing currentStopIndex or currentStop" });
        }

        // Ensure index is within bounds
        if (bus.currentStopIndex < 0) bus.currentStopIndex = 0;
        if (bus.currentStopIndex >= route.stops.length) {
            bus.currentStopIndex = route.stops.length - 1;
        }

        await bus.save();

        await Log.create({
            busId: bus._id,
            currentStop: route.stops[bus.currentStopIndex],
            nextStop: route.stops[bus.currentStopIndex + 1] || "Last Stop",
            timestamp: new Date(),
        });

        res.json({ success: true, bus, currentStop: route.stops[bus.currentStopIndex] });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// -------------------- STUDENT: BUS STATUS --------------------
app.get("/api/buses/:busId/status", auth(), async (req, res) => {
    try {
        const bus = await Bus.findById(req.params.busId);
        if (!bus) return res.status(404).json({ error: "Bus not found" });

        if (!bus.routeId) {
            return res.json({
                bus,
                route: null,
                currentStop: null,
                nextStop: null,
            });
        }

        const route = await Route.findById(bus.routeId);
        if (!route) {
            return res.json({
                bus,
                route: null,
                currentStop: null,
                nextStop: null,
            });
        }

        res.json({
            bus,
            route,
            currentStop: route.stops[bus.currentStopIndex] || null,
            nextStop: route.stops[bus.currentStopIndex + 1] || null,
        });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// -------------------- USER INFO APIS --------------------
app.get("/api/students/:id", auth(), async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ error: "User not found" });
        if (user.role !== "student") return res.status(403).json({ error: "Not a student" });
        
        // Remove password hash from response
        const { passwordHash, ...userInfo } = user.toObject();
        res.json(userInfo);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.get("/api/drivers/:id", auth(), async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ error: "User not found" });
        if (user.role !== "driver") return res.status(403).json({ error: "Not a driver" });
        
        // Find bus assigned to this driver
        const bus = await Bus.findOne({ driverId: user._id }).populate("routeId");
        
        // Remove password hash from response
        const { passwordHash, ...userInfo } = user.toObject();
        
        // Add bus and route information
        if (bus) {
            userInfo.busId = bus._id;
            userInfo.routeId = bus.routeId;
            userInfo.bus = bus;
        }
        
        res.json(userInfo);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.get("/api/admin/:id", auth(), async (req, res) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) return res.status(404).json({ error: "User not found" });
        if (user.role !== "admin") return res.status(403).json({ error: "Not an admin" });
        
        // Remove password hash from response
        const { passwordHash, ...userInfo } = user.toObject();
        res.json(userInfo);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// -------------------- SIMULATION ENGINE --------------------
const intervals = {};

app.post("/api/admin/simulate/start", auth(["admin"]), async (req, res) => {
    const { routeId } = req.body;

    if (intervals[routeId]) return res.json({ msg: "Already running" });

    intervals[routeId] = setInterval(async () => {
        const buses = await Bus.find({ routeId });
        const route = await Route.findById(routeId);

        for (let bus of buses) {
            bus.currentStopIndex++;
            if (bus.currentStopIndex >= route.stops.length)
                bus.currentStopIndex = route.stops.length - 1;

            await bus.save();

            await Log.create({
                busId: bus._id,
                currentStop: route.stops[bus.currentStopIndex],
                nextStop: route.stops[bus.currentStopIndex + 1] || null,
                timestamp: new Date(),
            });
        }
    }, 4000);

    res.json({ success: true });
});

// -------------------- START SERVER --------------------
mongoose
    .connect("mongodb://127.0.0.1:27017/bustracking")
    .then(() => {
        console.log("MongoDB Connected");
        app.listen(4000, () => console.log("Server running on port 4000"));
    })
    .catch((err) => console.log(err));
