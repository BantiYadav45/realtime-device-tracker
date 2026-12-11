
const socket = io();

// Store all device markers
const markers = {};

// Initialize Leaflet map
const map = L.map("Map", {
    zoomControl: true
}).setView([26.9124, 75.7873], 7);

// Add OpenStreetMap tiles
L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

console.log("Map initialized successfully");


// 1. SOCKET CONNECTION
socket.on("connect", () => {
    console.log("Connected to server:", socket.id);
});

socket.on("connect_error", (error) => {
    console.error("Socket connection error:", error.message);
});


// 2. GET DEVICE LOCATION
if (navigator.geolocation) {

    navigator.geolocation.watchPosition(

        (position) => {

            const latitude = position.coords.latitude;
            const longitude = position.coords.longitude;

            console.log("My location:", latitude, longitude);

            // Send location to backend
            socket.emit("send-location", {
                latitude,
                longitude
            });

        },

        (error) => {
            console.error("Location error:", error.message);
        },

        {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0
        }

    );

} else {
    console.error("Geolocation is not supported");
}


// 3. RECEIVE DEVICE LOCATION
socket.on("receive-location", (data) => {

    const { id, latitude, longitude } = data;

    console.log("Received location:", data);

    // Validate coordinates
    if (
        typeof id !== "string" ||
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude) ||
        latitude < -90 ||
        latitude > 90 ||
        longitude < -180 ||
        longitude > 180
    ) {
        console.error("Invalid location data:", data);
        return;
    }

    // Check if marker already exists
    if (markers[id]) {

        // Update existing marker
        markers[id].setLatLng([latitude, longitude]);

    } else {

        // Create new marker
        markers[id] = L.marker([latitude, longitude])
            .addTo(map)
            .bindPopup(`Device ID: ${id}`);

        console.log("New device added:", id);

        // Fit map to show all device markers
        const group = L.featureGroup(
            Object.values(markers)
        );

        map.fitBounds(group.getBounds().pad(0.2), {
            maxZoom: 16
        });

    }

    console.log(
        "Total active devices:",
        Object.keys(markers).length
    );

});


// 4. REMOVE DISCONNECTED DEVICE
socket.on("user-disconnected", (id) => {

    console.log("Device disconnected:", id);

    if (markers[id]) {

        map.removeLayer(markers[id]);

        delete markers[id];

    }

    console.log(
        "Remaining devices:",
        Object.keys(markers).length
    );

});
