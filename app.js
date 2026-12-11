
const express = require("express");
const app = express();
const http = require("http");
const socketio = require("socket.io");
const path = require("path");

const server = http.createServer(app);
const io = socketio(server);

// Store all active device locations
const activeLocations = new Map();

// EJS configuration
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// Static files
app.use(express.static(path.join(__dirname, "public")));

// Socket connection
io.on("connection", function (socket) {

    console.log("Device connected:", socket.id);

    // Send already connected devices to the new browser
    activeLocations.forEach(function (location, id) {

        socket.emit("receive-location", {
            id: id,
            latitude: location.latitude,
            longitude: location.longitude
        });

    });

    // Receive location
    socket.on("send-location", function (data) {

        const latitude = data?.latitude;
        const longitude = data?.longitude;

        // Validate coordinates
        if (
            !Number.isFinite(latitude) ||
            !Number.isFinite(longitude) ||
            latitude < -90 ||
            latitude > 90 ||
            longitude < -180 ||
            longitude > 180
        ) {
            console.log("Invalid location:", data);
            return;
        }

        // Save latest location
        activeLocations.set(socket.id, {
            latitude,
            longitude
        });

        console.log("Location updated:", socket.id);

        // Send updated location to all browsers
        io.emit("receive-location", {
            id: socket.id,
            latitude,
            longitude
        });

    });

    // Disconnect
    socket.on("disconnect", function () {

        console.log("Device disconnected:", socket.id);

        // Remove location from server
        activeLocations.delete(socket.id);

        // Tell all browsers to remove marker
        io.emit("user-disconnected", socket.id);

    });

});

// Home route
app.get("/", function (req, res) {
    res.render("index");
});

// Start server
server.listen(3000, function () {
    console.log("Server running at http://localhost:3000");
});
