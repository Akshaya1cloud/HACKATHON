const mongoose = require("mongoose");

const LogSchema = new mongoose.Schema({
    busId: { type: mongoose.Schema.Types.ObjectId, ref: "Bus" },
    currentStop: String,
    nextStop: String,
    timestamp: Date
});

module.exports = mongoose.model("Log", LogSchema);
