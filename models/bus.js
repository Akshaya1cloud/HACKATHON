const mongoose = require("mongoose");

const BusSchema = new mongoose.Schema({
    busNumber: String,
    capacity: Number,
    driverId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    routeId: { type: mongoose.Schema.Types.ObjectId, ref: "Route", default: null },
    currentStopIndex: { type: Number, default: 0 }
});

module.exports = mongoose.model("Bus", BusSchema);
