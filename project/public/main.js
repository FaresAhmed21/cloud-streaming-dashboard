const uploadForm = document.getElementById("upload-form");
const fileInput = document.getElementById("video-file");
const fileLabelText = document.getElementById("file-label-text");
const uploadButton = document.getElementById("upload-button");
const uploadStatus = document.getElementById("upload-status");

const videoListEl = document.getElementById("video-list");
const libraryStatus = document.getElementById("library-status");
const searchInput = document.getElementById("search-input");

const videoPlayer = document.getElementById("video-player");
const currentVideoInfo = document.getElementById("current-video-info");

let allVideos = [];
let activeVideoName = null;

function setStatus(el, message, type) {
  el.textContent = message || "";
  el.classList.remove("success", "error", "info");
  if (type) {
    el.classList.add(type);
  }
}

function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return "";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  const value = bytes / Math.pow(1024, i);
  return `${value.toFixed(1)} ${units[i]}`;
}

function renderVideoList(videos) {
  videoListEl.innerHTML = "";

  if (!videos.length) {
    setStatus(libraryStatus, "No videos yet. Upload one to get started.", "info");
    return;
  }

  setStatus(libraryStatus, `${videos.length} video(s) found.`, "info");

  videos.forEach((video) => {
    const li = document.createElement("li");
    li.className = "video-item";
    if (video.name === activeVideoName) {
      li.classList.add("active");
    }

    const nameDiv = document.createElement("div");
    nameDiv.className = "video-name";
    nameDiv.textContent = video.name;

    const metaDiv = document.createElement("div");
    metaDiv.className = "video-meta";
    const parts = [];
    if (video.size) {
      parts.push(formatBytes(video.size));
    }
    if (video.lastModified) {
      const dt = new Date(video.lastModified);
      parts.push(dt.toLocaleString());
    }
    metaDiv.textContent = parts.join(" • ");

    li.appendChild(nameDiv);
    li.appendChild(metaDiv);

    li.addEventListener("click", () => {
      playVideo(video);
    });

    videoListEl.appendChild(li);
  });
}

function refreshActiveHighlight() {
  const items = videoListEl.querySelectorAll(".video-item");
  items.forEach((item) => {
    const name = item.querySelector(".video-name")?.textContent;
    if (name === activeVideoName) {
      item.classList.add("active");
    } else {
      item.classList.remove("active");
    }
  });
}

function playVideo(video) {
  videoPlayer.src = video.url;
  videoPlayer.play().catch(() => {
    // Ignore autoplay errors (e.g., browser policy)
  });

  activeVideoName = video.name;
  refreshActiveHighlight();

  currentVideoInfo.innerHTML = "";
  const nameSpan = document.createElement("span");
  nameSpan.className = "name";
  nameSpan.textContent = video.name;

  const metaSpan = document.createElement("span");
  metaSpan.className = "meta";
  const parts = [];
  if (video.size) parts.push(formatBytes(video.size));
  if (video.lastModified) {
    const dt = new Date(video.lastModified);
    parts.push(dt.toLocaleString());
  }

  if (parts.length) {
    metaSpan.textContent = " • " + parts.join(" • ");
  }

  currentVideoInfo.appendChild(nameSpan);
  currentVideoInfo.appendChild(metaSpan);
}

async function fetchVideos() {
  try {
    setStatus(libraryStatus, "Loading videos...", "info");
    const res = await fetch("/api/videos");
    if (!res.ok) {
      throw new Error(`Server error ${res.status}`);
    }
    const data = await res.json();
    allVideos = data.items || [];

    const q = searchInput.value.trim().toLowerCase();
    const filtered = q
      ? allVideos.filter((v) => v.name.toLowerCase().includes(q))
      : allVideos;

    renderVideoList(filtered);
  } catch (err) {
    console.error(err);
    setStatus(
      libraryStatus,
      "Failed to load videos. Please try again later.",
      "error"
    );
  }
}

// Event: search filter
searchInput.addEventListener("input", () => {
  const q = searchInput.value.trim().toLowerCase();
  const filtered = q
    ? allVideos.filter((v) => v.name.toLowerCase().includes(q))
    : allVideos;
  renderVideoList(filtered);
});

// Event: file chosen
fileInput.addEventListener("change", () => {
  const file = fileInput.files?.[0];
  if (file) {
    fileLabelText.textContent = file.name;
  } else {
    fileLabelText.textContent = "Select video file";
  }
});

// Event: upload
uploadForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const file = fileInput.files?.[0];
  if (!file) {
    setStatus(uploadStatus, "Please choose a file first.", "error");
    return;
  }

  uploadButton.disabled = true;
  setStatus(uploadStatus, "Uploading...", "info");

  try {
    const formData = new FormData();
    formData.append("video", file);

    const res = await fetch("/api/upload", {
      method: "POST",
      body: formData,
    });

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      const msg =
        errData.error || `Upload failed with status ${res.status}.`;
      throw new Error(msg);
    }

    const data = await res.json();
    setStatus(uploadStatus, "Upload successful.", "success");

    // Reset file input
    fileInput.value = "";
    fileLabelText.textContent = "Select video file";

    // Refresh list and auto-play the uploaded video
    await fetchVideos();
    const uploaded = allVideos.find((v) => v.name === data.name) || {
      name: data.name,
      url: data.url,
    };
    playVideo(uploaded);
  } catch (err) {
    console.error(err);
    setStatus(uploadStatus, err.message || "Upload failed.", "error");
  } finally {
    uploadButton.disabled = false;
  }
});

// Initial load
fetchVideos();

