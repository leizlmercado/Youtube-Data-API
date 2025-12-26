# YouTube Data API

A high-performance video discovery dashboard built with the YouTube Data API v3, featuring real-time search, dynamic filtering, and detailed channel analytics.

## Features

- **Smart Video Search** Uses the YouTube Data API v3 to fetch videos based on user queries with optimized `async/await` logic.
- **Advanced Filtering** Allows users to sort results by relevance, view count, or upload date to find the most specific content.
- **Deep Channel Insights** Automatically fetches and displays channel avatars and subscriber counts for every video result.
- **Session Quota Tracker** Features a custom counter to monitor the number of API requests made during the current browser session.
- **Full Pagination** Easy navigation between multiple pages of results using API tokens.
- **Responsive Media Grid** A modern, mobile-friendly interface with dynamic loading states.

## How to Run

- Open `index.html` directly in your browser, or
- From the main hub (`index.html` in the root), click the **YouTube** button.


## Keyboard Shortcuts

| Key   |                                                     Action    |
|------ |                                ------------------------------ |
| Enter |     Triggers the YouTube search when the input field is active|


## Files

- `index.html`- Contains the search bar, current weather card, and the forecast grid.
- `style.css`- Defines the glassmorphism effects, animations, and the dual-theme color palette.
- `script.js`- Manages the `fetch` requests to the weather API, DOM manipulation, and geolocation logic.


## Technical Implementation

Optimized API Logic
- The script includes a fetchJSON wrapper that handles HTTP errors and implements clean data mapping from JSON to DOM elements. It captures snippet and statistics parts from the API to provide a comprehensive view of both video and channel metadata.