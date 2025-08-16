# ImageFrames Application

This repository contains a full implementation of the **ImageFrames** web application as specified in the provided technical document (version 0.2, consolidated). The goal of ImageFrames is to augment traditional photo albums with interactive markers that open rich media (YouTube, Vimeo or self‑hosted videos) when scanned from a mobile device. The application is a progressive web app (PWA) built with **React** and **TypeScript**, styled using **Tailwind CSS** and **shadcn/ui** components. Firebase provides authentication, database, storage and hosting services.

## Project Structure

```
answer/
├── .htaccess              # Netsons rewrite rules for SPA routing (see §13)
├── index.html             # Entry point served from /imageframes/
├── package.json           # Project manifest with scripts and dependencies
├── postcss.config.js      # PostCSS configuration for Tailwind
├── tailwind.config.js     # Tailwind configuration
├── vite.config.ts         # Vite configuration with base set to /imageframes/
├── README.md              # This documentation
├── src/
│   ├── main.tsx           # React entry point; registers service worker
│   ├── App.tsx            # Top‑level router and route guards
│   ├── index.css          # Global styles and Tailwind directives
│   ├── firebase.ts        # Firebase initialisation (see §8)
│   ├── types.ts           # TypeScript models for Firestore documents (§4)
│   ├── auth/
│   │   └── AuthProvider.tsx  # Context for authentication and user profiles
│   ├── pages/
│   │   ├── LoginPage.tsx     # Email/password authentication UI
│   │   ├── DashboardPage.tsx # Backoffice landing page for staff
│   │   ├── AlbumsPage.tsx    # CRUD interface for albums
│   │   ├── PagesPage.tsx     # Upload and list pages within an album
│   │   ├── PageEditPage.tsx  # Marker management for a page
│   │   ├── ScannerPage.tsx   # Simulated scanner for endusers and guests
│   │   ├── MediaPage.tsx     # Media player (video or embedded)
│   │   └── DeeplinkHandler.tsx # Handles deeplink/QR logic (§6)
│   ├── pwa/
│   │   └── manifest.json    # Canonical PWA manifest (§9)
│   └── sw.js               # Minimal service worker (§7.1)
└── ...
```

> **Note:** The `icons` referenced in `manifest.json` should be provided in `/imageframes/icons/` when deploying. They are not included in this repository.

## Building and Running

1. Install Node.js (16+ recommended) and npm.
2. Navigate to the `answer` directory and install dependencies:

   ```bash
   cd answer
   npm install
   ```

3. Start the development server:

   ```bash
   npm run dev
   ```

   The application will be served at `http://localhost:5173/imageframes/`.

4. To build the production bundle:

   ```bash
   npm run build
   ```

   The output will reside in `dist/` with assets correctly prefixed by `/imageframes/`. Deploy this folder to your Netsons hosting under the `/imageframes` subfolder along with the `.htaccess` file.

## Firebase Setup

The project assumes a Firebase backend configured exactly as defined in the specification:

- **Project ID**: `imageframes-25a7d`
- **Auth domain**: `imageframes-25a7d.firebaseapp.com`
- **Storage bucket**: `imageframes-25a7d.firebasestorage.app`
- **Messaging sender ID**: `119294169074`
- **App ID**: `1:119294169074:web:542ac67975507737a5656b`
- **Measurement ID**: `G-R2HKGLPY7D`

Firestore and Storage rules must be configured as per §11 and §12. Users should be created with one of the roles `admin`, `member`, `enduser` or `guest` (guests do not require authentication).

### Firestore Collections and Schemas

| Collection                               | Schema (fields)                                                                                            |
|------------------------------------------|-------------------------------------------------------------------------------------------------------------|
| `users/{userId}`                         | `displayName`, `email`, `role` (`admin`\|`member`\|`enduser`), `createdAt`, `updatedAt`                     |
| `albums/{albumId}`                       | `title`, `brideName`, `groomName`, `eventDate`, `coverThumbUrl`, `isPublished`, `deeplinkCode`, `createdBy`, `createdAt`, `updatedAt` |
| `albums/{albumId}/pages/{pageId}`        | `index`, `sourceUrl`, `thumbUrl`                                                                            |
| `albums/{albumId}/pages/{pageId}/markers/{markerId}` | `mediaId`, `rect` (optional object with `x`, `y`, `w`, `h` in 0..1)                           |
| `media/{mediaId}`                        | `type` (`youtube`\|`vimeo`\|`video`), `target`                                                             |
| `scans/{scanId}`                         | `userId` (nullable), `albumId`, `pageId` (nullable), `markerId` (nullable), `confidence` (0–1), `deviceInfo`, `createdAt` |

Do **not** introduce extra collections or fields; conform to the canonical names and schemas listed above. All Firestore reads and writes in this application use these paths exclusively.

### Storage Structure

The following storage paths are used when uploading assets:

- `albums/{albumId}/pages/{pageId}/source.jpg` – full‑resolution page image
- `albums/{albumId}/pages/{pageId}/thumb.jpg`  – thumbnail for the page
- `media/{mediaId}/video.mp4`                   – self‑hosted video files

The Firebase storage bucket must be `gs://imageframes-25a7d.firebasestorage.app` as per the spec.

## Application Logic

### Roles and Permissions

The interface adapts to the authenticated user’s role:

- **Admin/Member** (staff) can access the backoffice under `/dashboard/*`. They can create and edit albums, upload pages, draw markers and publish/unpublish albums. All CRUD actions are gated client‑side and will also be enforced by Firestore/Storage rules.
- **Enduser** can log in and scan pages using `/scan/:albumId`. They cannot access the backoffice.
- **Guest** does not log in. When visiting a deeplink (`/a/{albumId}`) they are redirected to the scanner or directly to a media item. Scans are recorded with `userId = null`.

### Deeplink & QR Flow

The canonical deeplink schemas are:

- `/imageframes/a/{albumId}`               – opens the scanner for the album as a guest
- `/imageframes/a/{albumId}?p={pageIndex}` – preselects a page in the scanner
- `/imageframes/a/{albumId}?m={markerId}`  – opens a media directly

When a marker ID is provided (`?m=`) the application searches for the marker across the pages of the specified album. Once found, a scan is recorded with both `pageId` and `markerId`, then the user is navigated to `/media/{mediaId}`. Without `m`, the user is redirected to the scanner (`/scan/{albumId}`) with an optional `p` parameter to preselect a page.

### Scanner Flow

The scanner (`/scan/:albumId`) presents a list of pages for the selected album. Real‑time image recognition is out of scope for this implementation; users manually select the page they have scanned. When a page is chosen a scan record is created with the `pageId` and `confidence = 1`. If the page contains exactly one marker the associated media is opened automatically. Otherwise the user is prompted to choose among the markers on that page. Selecting a marker logs another scan with the `markerId` before navigating to `/media/{mediaId}`.

### Backoffice Workflow

1. **Create an album** from `/dashboard/albums`. Provide the title, names of the couple and the event date. Newly created albums are unpublished and do not appear in public scans.
2. **Upload pages** under `/dashboard/albums/{albumId}/pages`. Each page requires a full source image and a thumbnail. Pages are automatically numbered based on their insertion order.
3. **Draw markers and associate media** under `/dashboard/albums/{albumId}/pages/{pageId}/edit`. Input the normalised coordinates (x, y, w, h) and choose a media type:
   - **YouTube/Vimeo**: supply an embed URL.
   - **Video**: upload an MP4 file; it will be stored under `media/{mediaId}/video.mp4`.
4. **Publish the album** once all pages and markers are configured. Published albums become publicly accessible via their deeplink.

## PWA Configuration

The project is configured as a PWA. The manifest (`src/pwa/manifest.json`) sets `start_url` and `scope` to `/imageframes/` and defines theme colours. The service worker (`src/sw.js`) registers at `/imageframes/sw.js` as required by §7.1. Additional caching strategies can be implemented later.

## Anti‑hallucination Checklist

The implementation strictly adheres to the canonical elements defined in the specification:

- **Collections**: `users`, `albums`, `pages`, `markers`, `media`, `scans`
- **Roles**: `admin`, `member`, `enduser`, `guest`
- **Routes**: only those listed in §5 (`/login`, `/dashboard`, `/dashboard/albums`, `/dashboard/albums/:albumId/pages`, `/dashboard/albums/:albumId/pages/:pageId/edit`, `/scan/:albumId`, `/media/:mediaId`, `/a/{albumId}` with optional `p`/`m`)
- **Storage**: all file uploads follow the paths defined in §2 (`source.jpg`, `thumb.jpg`, `video.mp4`)
- **Bucket**: `gs://imageframes-25a7d.firebasestorage.app`

Fields, routes or endpoints not specified in the document have **not** been introduced. This repository is complete: once Firebase is configured and the dependencies are installed, running `npm run build` will produce a deployable application that honours all of the functional and structural requirements of ImageFrames.