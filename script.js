const API_KEY = "AIzaSyC1uwJkePHJKIo3PBfjw9T_UoDqJz0Et_c";
const API_BASE = "https://www.googleapis.com/youtube/v3";

// DOM elements
const searchInput = document.getElementById("search-input");
const searchButton = document.getElementById("search-button");
const sortSelect = document.getElementById("sort-select");
const loaderEl = document.getElementById("loader");
const errorEl = document.getElementById("error");
const resultsEl = document.getElementById("results");
const emptyStateEl = document.getElementById("empty-state");
const resultsSummaryEl = document.getElementById("results-summary");
const paginationEl = document.getElementById("pagination");
const prevPageBtn = document.getElementById("prev-page");
const nextPageBtn = document.getElementById("next-page");
const pageInfoEl = document.getElementById("page-info");
const quotaUsageEl = document.querySelector("#quota-usage span[data-requests]");

// Pagination state
let currentQuery = "";
let currentOrder = "relevance";
let nextPageToken = null;
let prevPageToken = null;
let currentPage = 1;

// Simple quota tracker for this browser session (not the real Google quota)
let requestCount = 0;

function incrementRequestCount() {
  requestCount += 1;
  if (quotaUsageEl) {
    quotaUsageEl.textContent = String(requestCount);
  }
}

function showLoader(show) {
  loaderEl.style.display = show ? "flex" : "none";
}

function showError(message) {
  if (!message) {
    errorEl.style.display = "none";
    errorEl.textContent = "";
    return;
  }
  errorEl.style.display = "block";
  errorEl.innerHTML = `<strong>Error:</strong> ${message}`;
}

function clearResults() {
  resultsEl.innerHTML = "";
}

function updateResultsSummary(total, query) {
  if (!query) {
    resultsSummaryEl.textContent = "Search for something to get started.";
    return;
  }
  if (typeof total === "number") {
    resultsSummaryEl.textContent = `Showing results for "${query}" – about ${total.toLocaleString()} videos.`;
  } else {
    resultsSummaryEl.textContent = `Showing results for "${query}".`;
  }
}

function updatePaginationUI() {
  paginationEl.hidden = !nextPageToken && !prevPageToken;
  prevPageBtn.disabled = !prevPageToken;
  nextPageBtn.disabled = !nextPageToken;
  pageInfoEl.textContent = `Page ${currentPage}`;
}

function formatPublishedDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Unknown date";
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

// Map: channelsResponse.items → quick lookup by channelId
function buildChannelMap(channels) {
  const map = new Map();
  channels.forEach((ch) => {
    if (ch && ch.id) {
      map.set(ch.id, ch);
    }
  });
  return map;
}

// Render a single video card
function createVideoCard(video, channelMap) {
  const { id, snippet } = video;
  const videoId = id.videoId || id;
  const title = snippet?.title ?? "Untitled video";
  const description = snippet?.description ?? "";
  const thumbUrl =
    snippet?.thumbnails?.high?.url ||
    snippet?.thumbnails?.medium?.url ||
    snippet?.thumbnails?.default?.url ||
    "";
  const channelId = snippet?.channelId;
  const channelTitle = snippet?.channelTitle ?? "Unknown channel";
  const publishedAt = snippet?.publishedAt;

  const channelInfo = channelId ? channelMap.get(channelId) : null;
  const channelThumb =
    channelInfo?.snippet?.thumbnails?.default?.url ||
    channelInfo?.snippet?.thumbnails?.high?.url ||
    "";
  const subsCount = channelInfo?.statistics?.subscriberCount;

  const card = document.createElement("article");
  card.className = "card";

  const thumbDiv = document.createElement("div");
  thumbDiv.className = "card-thumb";
  const img = document.createElement("img");
  img.src = thumbUrl;
  img.alt = title;
  thumbDiv.appendChild(img);

  const badge = document.createElement("div");
  badge.className = "card-badge";
  badge.textContent = "Video";
  thumbDiv.appendChild(badge);

  thumbDiv.addEventListener("click", () => {
    window.open(`https://www.youtube.com/watch?v=${videoId}`, "_blank");
  });

  card.appendChild(thumbDiv);

  const body = document.createElement("div");
  body.className = "card-body";

  const titleEl = document.createElement("h2");
  titleEl.className = "card-title";
  titleEl.textContent = title;
  body.appendChild(titleEl);

  const channelRow = document.createElement("div");
  channelRow.className = "card-channel";

  const avatar = document.createElement("div");
  avatar.className = "channel-avatar";
  if (channelThumb) {
    avatar.style.backgroundImage = `url("${channelThumb}")`;
    avatar.style.backgroundSize = "cover";
    avatar.style.backgroundPosition = "center";
    avatar.textContent = "";
  } else {
    avatar.textContent = channelTitle.charAt(0).toUpperCase();
  }
  channelRow.appendChild(avatar);

  const channelText = document.createElement("div");
  channelText.textContent = channelTitle;
  channelRow.appendChild(channelText);

  body.appendChild(channelRow);

  const metaRow = document.createElement("div");
  metaRow.className = "card-meta";

  const orderPill = document.createElement("span");
  orderPill.className = "meta-pill";
  orderPill.textContent = `Sort: ${currentOrder}`;
  metaRow.appendChild(orderPill);

  if (subsCount) {
    const subsPill = document.createElement("span");
    subsPill.className = "meta-pill";
    subsPill.textContent = `${Number(subsCount).toLocaleString()} subs`;
    metaRow.appendChild(subsPill);
  }

  body.appendChild(metaRow);

  const descEl = document.createElement("p");
  descEl.className = "card-description";
  descEl.textContent = description;
  body.appendChild(descEl);

  const footer = document.createElement("div");
  footer.className = "card-footer";

  const openBtn = document.createElement("button");
  openBtn.className = "open-button";
  openBtn.type = "button";
  openBtn.textContent = "Open on YouTube";
  openBtn.addEventListener("click", () => {
    window.open(`https://www.youtube.com/watch?v=${videoId}`, "_blank");
  });

  const dateSpan = document.createElement("span");
  dateSpan.className = "published-date";
  dateSpan.textContent = publishedAt ? formatPublishedDate(publishedAt) : "";

  footer.appendChild(openBtn);
  footer.appendChild(dateSpan);

  body.appendChild(footer);

  card.appendChild(body);

  return card;
}

async function fetchJSON(url) {
  incrementRequestCount();
  const res = await fetch(url);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`HTTP ${res.status} – ${text.slice(0, 120)}`);
  }
  return res.json();
}

async function searchYouTube(query, order, pageToken = "") {
  const params = new URLSearchParams({
    key: API_KEY,
    part: "snippet",
    type: "video",
    maxResults: "12",
    q: query,
    order: order || "relevance",
  });

  if (pageToken) {
    params.set("pageToken", pageToken);
  }

  const url = `${API_BASE}/search?${params.toString()}`;
  return fetchJSON(url);
}

async function fetchChannelInfo(channelIds) {
  if (!channelIds.length) return { items: [] };

  const uniqueIds = Array.from(new Set(channelIds));

  const params = new URLSearchParams({
    key: API_KEY,
    part: "snippet,statistics",
    id: uniqueIds.join(","),
    maxResults: "50",
  });

  const url = `${API_BASE}/channels?${params.toString()}`;
  return fetchJSON(url);
}

async function runSearch(pageToken = "") {
  const rawQuery = searchInput.value.trim();
  const query = rawQuery || "JavaScript tutorial"; // default if empty
  const order = sortSelect.value || "relevance";

  if (!API_KEY || API_KEY === "YOUR_YOUTUBE_API_KEY_HERE") {
    showError("Please set your YouTube Data API key in script.js before searching.");
    return;
  }

  currentQuery = query;
  currentOrder = order;
  showError("");
  emptyStateEl.style.display = "none";
  clearResults();
  showLoader(true);

  try {
    const searchData = await searchYouTube(query, order, pageToken);

    const items = searchData.items || [];
    nextPageToken = searchData.nextPageToken || null;
    prevPageToken = searchData.prevPageToken || null;

    if (!pageToken) {
      currentPage = 1;
    } else if (pageToken === nextPageToken) {
      // we already updated from previous call
    }

    if (!pageToken && !items.length) {
      updateResultsSummary(0, query);
      emptyStateEl.style.display = "block";
      paginationEl.hidden = true;
      return;
    }

    const totalResults = searchData.pageInfo?.totalResults;
    updateResultsSummary(totalResults, query);

    const channelIds = items
      .map((item) => item.snippet?.channelId)
      .filter(Boolean);

    const channelData = await fetchChannelInfo(channelIds);
    const channelMap = buildChannelMap(channelData.items || []);

    items.forEach((video) => {
      const card = createVideoCard(video, channelMap);
      resultsEl.appendChild(card);
    });

    updatePaginationUI();
  } catch (err) {
    console.error(err);
    showError(err.message || "Something went wrong while talking to the YouTube API.");
    paginationEl.hidden = true;
  } finally {
    showLoader(false);
  }
}

// Event listeners
searchButton.addEventListener("click", () => {
  currentPage = 1;
  runSearch();
});

searchInput.addEventListener("keydown", (evt) => {
  if (evt.key === "Enter") {
    currentPage = 1;
    runSearch();
  }
});

sortSelect.addEventListener("change", () => {
  currentPage = 1;
  runSearch();
});

nextPageBtn.addEventListener("click", () => {
  if (!nextPageToken) return;
  currentPage += 1;
  runSearch(nextPageToken);
});

prevPageBtn.addEventListener("click", () => {
  if (!prevPageToken || currentPage <= 1) return;
  currentPage -= 1;
  runSearch(prevPageToken);
});

// Optionally: run an initial search so the page isn't empty on load
// Comment this out if your teacher wants the page to be blank first.
// runSearch();


