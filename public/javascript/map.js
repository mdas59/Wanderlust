const map = new maplibregl.Map({
  container: "map", // ID of the div
  style: "https://demotiles.maplibre.org/style.json", // OpenFreeMap's free style
  center: coordinates, // [longitude, latitude]
  zoom: 9,
});

// Create a popup
const popup = new maplibregl.Popup({ offset: 25 }).setHTML(
  `<h4>${listingLocation}</h4><p>exact location proided after booking</p>`,
);

console.log(coordinates);
// Add a marker (The "Airbnb" pin)
new maplibregl.Marker({ color: "#FF385C" })
  .setLngLat(coordinates)
  .setPopup(popup)
  .addTo(map);

// Add navigation controls (zoom in/out)
map.addControl(new maplibregl.NavigationControl());
