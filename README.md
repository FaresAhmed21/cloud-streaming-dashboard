# Cloud Streaming Dashboard

A small Node.js web app that turns a video library into a cloud-backed streaming dashboard: upload a video, it is written to Azure Blob Storage, and the browser lists, searches and plays whatever is in the container.

Built as the working prototype for a CSE5634 (Special Topics in Computer Engineering) team project (5 members) on moving an on-premises media streaming service to the cloud. The written architecture and migration study is not part of this repository; this repo holds the code.

## What it does

- `POST /api/upload` accepts a video file (multipart, handled by Multer in memory) and stores it in the configured Blob Storage container under a timestamped name.
- `GET /api/videos` lists the blobs in that container and returns each blob's name and URL.
- The front end in `project/public` is a single page with an upload form and status line, a searchable library list, and an HTML5 player. After an upload the list refreshes and the new video starts playing; clicking an item in the library plays it.

## Tech

- Node.js with Express
- Multer for multipart uploads (in-memory storage)
- `@azure/storage-blob` for Blob Storage access
- Plain HTML, CSS and JavaScript on the client, no framework

## Layout

```
project/
  server.js            Express server: static files, /api/videos, /api/upload
  public/
    index.html         Dashboard page (upload, library, player)
    main.js            Upload, list, search and playback logic
    styles.css         Styling
```

## Running it

1. Install the dependencies:

   ```
   npm install express multer @azure/storage-blob dotenv
   ```

2. Create a `.env` file in the project root:

   ```
   AZURE_STORAGE_CONNECTION_STRING=...
   AZURE_STORAGE_CONTAINER_NAME=...
   AZURE_STORAGE_ACCOUNT_NAME=...
   PORT=3000
   ```

3. Start the server and open http://localhost:3000:

   ```
   node project/server.js
   ```

The container has to exist in the storage account before the app runs; the server reads and writes blobs in it but does not create it.

## Result

An uploaded video is stored in Blob Storage, appears in the library list, and plays back from its blob URL in the page's player. That storage-backed flow is the piece the migration study builds on.
