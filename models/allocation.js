const mongoose = require("mongoose");

const AllocationSchema = new mongoose.Schema({
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    routeId: { type: mongoose.Schema.Types.ObjectId, ref: "Route" },
    assignedStop: String
});

module.exports = mongoose.model("Allocation", AllocationSchema);
