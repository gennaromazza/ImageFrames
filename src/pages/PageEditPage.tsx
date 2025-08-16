import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  db,
  storage,
  doc,
  getDoc,
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  Timestamp,
  ref,
  uploadBytes,
  getDownloadURL,
} from '../firebase';
import type { PageDoc, MarkerDoc, MediaDoc } from '../types';

/**
 * PageEditPage allows staff to manage markers on a particular page. A marker
 * associates a region of the page with a media resource. Since the
 * specification does not prescribe a detailed schema for markers or
 * media, this implementation uses minimal fields that support the core
 * workflow: bounding box coordinates and media linkage.
 */
const PageEditPage: React.FC = () => {
  const { albumId, pageId } = useParams<{ albumId: string; pageId: string }>();
  const [page, setPage] = useState<PageDoc | null>(null);
  const [markers, setMarkers] = useState<{ id: string; data: MarkerDoc }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form state for creating a marker
  const [showMarkerForm, setShowMarkerForm] = useState(false);
  const [rectX, setRectX] = useState(0);
  const [rectY, setRectY] = useState(0);
  const [rectW, setRectW] = useState(0.1);
  const [rectH, setRectH] = useState(0.1);
  const [mediaType, setMediaType] = useState<'youtube' | 'vimeo' | 'video'>('youtube');
  const [mediaTarget, setMediaTarget] = useState('');
  const [mediaFile, setMediaFile] = useState<File | null>(null);

  const fetchPage = async () => {
    if (!albumId || !pageId) return;
    const pageRef = doc(db, 'albums', albumId, 'pages', pageId);
    const snap = await getDoc(pageRef);
    if (snap.exists()) {
      setPage(snap.data() as PageDoc);
    }
  };

  const fetchMarkers = async () => {
    if (!albumId || !pageId) return;
    const markersRef = collection(db, 'albums', albumId, 'pages', pageId, 'markers');
    const snap = await getDocs(markersRef);
    const docs: { id: string; data: MarkerDoc }[] = [];
    snap.forEach((docSnap) => {
      docs.push({ id: docSnap.id, data: docSnap.data() as MarkerDoc });
    });
    setMarkers(docs);
  };

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        await fetchPage();
        await fetchMarkers();
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [albumId, pageId]);

  const handleAddMarker = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!albumId || !pageId) return;
    try {
      let mediaId = '';
      // Add media document
      if (mediaType === 'video' && mediaFile) {
        // Create media doc
        const mediaRef = await addDoc(collection(db, 'media'), {
          type: 'video',
          target: '',
        } as MediaDoc);
        mediaId = mediaRef.id;
        // Upload mp4 to storage
        const filePath = `media/${mediaId}/video.mp4`;
        const fileRef = ref(storage, filePath);
        await uploadBytes(fileRef, mediaFile);
        const videoUrl = await getDownloadURL(fileRef);
        await updateDoc(mediaRef, { target: videoUrl });
      } else if (mediaType === 'youtube' || mediaType === 'vimeo') {
        const mediaRef = await addDoc(collection(db, 'media'), {
          type: mediaType,
          target: mediaTarget.trim(),
        } as MediaDoc);
        mediaId = mediaRef.id;
      }
      // Create marker doc with coordinates and media link
      const markersRef = collection(db, 'albums', albumId, 'pages', pageId, 'markers');
      const marker: MarkerDoc = {
        mediaId,
        rect: { x: rectX, y: rectY, w: rectW, h: rectH },
      };
      await addDoc(markersRef, marker);
      // Reset form
      setRectX(0);
      setRectY(0);
      setRectW(0.1);
      setRectH(0.1);
      setMediaTarget('');
      setMediaFile(null);
      setShowMarkerForm(false);
      await fetchMarkers();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDeleteMarker = async (markerId: string) => {
    if (!albumId || !pageId) return;
    await deleteDoc(doc(db, 'albums', albumId, 'pages', pageId, 'markers', markerId));
    await fetchMarkers();
  };

  return (
    <div className="p-8">
      <h1 className="mb-4 text-2xl font-semibold">Edit Page</h1>
      {error && <p className="mb-4 text-red-500">{error}</p>}
      {loading ? (
        <p>Loading…</p>
      ) : (
        <div className="space-y-6">
          {page && (
            <div>
              <img src={page.sourceUrl} alt="Page" className="w-full rounded border" />
            </div>
          )}
          {/* Marker creation */}
          <div>
            <button
              onClick={() => setShowMarkerForm(!showMarkerForm)}
              className="rounded bg-green-600 px-4 py-2 text-white hover:bg-green-700"
            >
              {showMarkerForm ? 'Cancel' : 'Add Marker'}
            </button>
            {showMarkerForm && (
              <form onSubmit={handleAddMarker} className="mt-4 space-y-4 rounded border p-4">
                <h2 className="text-lg font-medium">New marker</h2>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium">Rect X (0-1)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="1"
                      value={rectX}
                      onChange={(e) => setRectX(parseFloat(e.target.value))}
                      className="mt-1 w-full rounded border px-2 py-1"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium">Rect Y (0-1)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="1"
                      value={rectY}
                      onChange={(e) => setRectY(parseFloat(e.target.value))}
                      className="mt-1 w-full rounded border px-2 py-1"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium">Rect W (0-1)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="1"
                      value={rectW}
                      onChange={(e) => setRectW(parseFloat(e.target.value))}
                      className="mt-1 w-full rounded border px-2 py-1"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium">Rect H (0-1)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="1"
                      value={rectH}
                      onChange={(e) => setRectH(parseFloat(e.target.value))}
                      className="mt-1 w-full rounded border px-2 py-1"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium">Media type</label>
                  <select
                    value={mediaType}
                    onChange={(e) => setMediaType(e.target.value as any)}
                    className="mt-1 w-full rounded border px-2 py-1"
                  >
                    <option value="youtube">YouTube</option>
                    <option value="vimeo">Vimeo</option>
                    <option value="video">Video (mp4)</option>
                  </select>
                </div>
                {mediaType === 'video' ? (
                  <div>
                    <label className="block text-sm font-medium">Upload video (mp4)</label>
                    <input
                      type="file"
                      accept="video/mp4"
                      required
                      onChange={(e) => setMediaFile(e.target.files?.[0] || null)}
                      className="mt-1 block w-full text-sm file:rounded file:border file:bg-blue-50 file:px-3 file:py-2"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-sm font-medium">Video URL</label>
                    <input
                      type="url"
                      required
                      value={mediaTarget}
                      onChange={(e) => setMediaTarget(e.target.value)}
                      className="mt-1 w-full rounded border px-3 py-2"
                    />
                  </div>
                )}
                <button
                  type="submit"
                  className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
                >
                  Create marker
                </button>
              </form>
            )}
          </div>
          {/* Existing markers */}
          <div>
            <h2 className="mb-2 text-lg font-semibold">Markers</h2>
            {markers.length === 0 ? (
              <p>No markers created yet.</p>
            ) : (
              <div className="space-y-2">
                {markers.map(({ id, data }) => (
                  <div key={id} className="rounded border p-3">
                    <p className="text-sm">
                      <strong>Media ID:</strong> {data.mediaId}
                    </p>
                    {data.rect && (
                      <p className="text-sm">
                        <strong>Rect:</strong> x={data.rect.x.toFixed(2)}, y={data.rect.y.toFixed(2)}, w={
                          data.rect.w.toFixed(2)
                        }, h={data.rect.h.toFixed(2)}
                      </p>
                    )}
                    <div className="mt-2 space-x-2">
                      <button
                        onClick={() => handleDeleteMarker(id)}
                        className="rounded bg-red-600 px-3 py-1 text-sm text-white hover:bg-red-700"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default PageEditPage;