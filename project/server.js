const express = require("express");
const multer = require("multer");
const path = require("path");
const { BlobServiceClient } = require("@azure/storage-blob");
require("dotenv").config();

const app = express();
const port = process.env.PORT || 3000;

app.use(express.static(path.join(__dirname, "public")));
const upload = multer({ storage: multer.memoryStorage() });

const blobServiceClient = BlobServiceClient.fromConnectionString(process.env.AZURE_STORAGE_CONNECTION_STRING);
const containerClient = blobServiceClient.getContainerClient(process.env.AZURE_STORAGE_CONTAINER_NAME);

app.get("/api/videos", async (req, res) => {
  try {
    const videos = [];
    for await (const blob of containerClient.listBlobsFlat()) {
      videos.push({
        name: blob.name,
        url: `https://${process.env.AZURE_STORAGE_ACCOUNT_NAME}.blob.core.windows.net/${process.env.AZURE_STORAGE_CONTAINER_NAME}/${encodeURIComponent(blob.name)}`
      });
    }
    res.json({ items: videos });
  } catch (err) {
    res.status(500).json({ error: "Failed to list videos." });
  }
});

app.post("/api/upload", upload.single("video"), async (req, res) => {
  try {
    const blobName = `${Date.now()}-${req.file.originalname}`;
    const blockBlobClient = containerClient.getBlockBlobClient(blobName);
    await blockBlobClient.uploadData(req.file.buffer, {
      blobHTTPHeaders: { blobContentType: req.file.mimetype }
    });
    res.status(201).json({ message: "Upload successful", name: blobName });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(port, () => console.log(`Server running on ${port}`));
