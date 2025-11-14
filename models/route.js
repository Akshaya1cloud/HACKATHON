const mongoose = require("mongoose");

const RouteSchema = new mongoose.Schema({
    routeName: String,
    stops: [String],
    busId: { type: mongoose.Schema.Types.ObjectId, ref: "Bus", default: null }
});

module.exports = mongoose.model("Route", RouteSchema);
