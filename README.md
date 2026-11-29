# uOSpots

**uOSpots** is a web application that helps University of Ottawa students find open classrooms for studying. When libraries and other common study spaces are full, students can use uOSpots to find more places to study on campus.

![uOSpots desktop and mobile views](uospots-demo.png)

## Features

- Displays classrooms with available study time across the University of Ottawa campus.
- Sorts buildings by walking distance when the visitor allows location access.
- Updates room statuses and available times as the day progresses.
- Shows building locations on an interactive map.
- Lists classrooms by building with their current status and remaining available times.

## Tech Stack

### Frontend

- **React and TypeScript** build the map and classroom list.
- **vinext and Cloudflare Workers** serve the website and availability API.
- **Mapbox GL JS** displays the campus map.
- **Geolocation API** provides an optional starting point for walking-distance sorting.

### Backend

- **Cloudflare R2** stores the prepared room availability data.
- **Python and FastAPI** serve walking distances from a separate Cloudflare Worker.
- **Dijkstra's algorithm** calculates distances along the campus walking network.
- **OpenStreetMap** provides the [walking network data © OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under the Open Database License (ODbL).
