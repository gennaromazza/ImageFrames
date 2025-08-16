/**
 * TypeScript types for canonical data models. Where the specification
 * defines explicit schemas these types mirror the shape directly. For
 * subcollections (pages and markers) which are not formally defined in
 * the spec, minimal interfaces are provided to support the UI while
 * avoiding the addition of unnecessary fields.
 */

// Role enumeration as defined in §10
export type Role = 'admin' | 'member' | 'enduser' | 'guest';

// User document as defined in §4
export interface UserDoc {
  displayName: string;
  email: string;
  role: Role;
  createdAt: any; // Firestore Timestamp
  updatedAt: any;
}

// Album document as defined in §4
export interface AlbumDoc {
  title: string;
  brideName: string;
  groomName: string;
  eventDate: any;
  coverThumbUrl: string;
  isPublished: boolean;
  deeplinkCode: string;
  createdBy: string;
  createdAt: any;
  updatedAt: any;
}

// Page document. Schema not formally defined; we only capture
// information necessary for ordering and storage URLs. The pageId is
// implicitly defined by the document ID in Firestore.
export interface PageDoc {
  // Index of the page within the album (zero‑based)
  index: number;
  // URL for the full resolution source image
  sourceUrl: string;
  // URL for the thumbnail image
  thumbUrl: string;
}

// Marker document. Schema not defined; we store the associated media
// identifier and an arbitrary shape describing the area (rectangle) on
// the page as normalised coordinates (0..1). Coordinates are optional
// because some markers may be simple hotspots without geometry.
export interface MarkerDoc {
  mediaId: string;
  // Normalised coordinates: x, y, width, height (0..1). Optional.
  rect?: { x: number; y: number; w: number; h: number };
}

// Media document. Schema not formally defined; we include the type and
// target. If type is 'video', target references a Storage path; for
// 'youtube' and 'vimeo' the target is an embed URL.
export interface MediaDoc {
  type: 'youtube' | 'vimeo' | 'video';
  target: string;
}

// Scan document as defined in §4
export interface ScanDoc {
  userId: string | null;
  albumId: string;
  pageId: string | null;
  markerId: string | null;
  confidence: number;
  deviceInfo: string;
  createdAt: any;
}