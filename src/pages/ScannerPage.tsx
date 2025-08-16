import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import {
  db,
  collection,
  getDocs,
  addDoc,
  Timestamp,
} from '../firebase';
import type { PageDoc, MarkerDoc, ScanDoc } from '../types';
import { useAuth } from '../auth/AuthProvider';

/**
 * ScannerPage simulates the scanning process for endusers and guests. In
 * absence of a real image recognition pipeline this page lists the
 * available pages and markers for the selected album and records a
 * scan in Firestore when the user selects a page/marker. If a page
 * contains a single marker it is opened automatically.
 */
const ScannerPage: React.FC = () => {
  const { albumId } = useParams<{ albumId: string }>();
  // Read optional query parameters p (page index) or m (marker id). The
  // DeeplinkHandler will redirect with these parameters when present.
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [pages, setPages] = useState<{ id: string; data: PageDoc }[]>([]);
  const [selectedPage, setSelectedPage] = useState<string | null>(null);
  const [markers, setMarkers] = useState<{ id: string; data: MarkerDoc }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPages = async () => {
    if (!albumId) return;
    const pagesRef = collection(db, 'albums', albumId, 'pages');
    const snap = await getDocs(pagesRef);
    const docs: { id: string; data: PageDoc }[] = [];
    snap.forEach((docSnap) => docs.push({ id: docSnap.id, data: docSnap.data() as PageDoc }));
    // Sort by index
    docs.sort((a, b) => a.data.index - b.data.index);
    setPages(docs);
  };

  const fetchMarkersForPage = async (pageId: string) => {
    if (!albumId) return [] as { id: string; data: MarkerDoc }[];
    const markersRef = collection(db, 'albums', albumId, 'pages', pageId, 'markers');
    const snap = await getDocs(markersRef);
    const docs: { id: string; data: MarkerDoc }[] = [];
    snap.forEach((docSnap) => docs.push({ id: docSnap.id, data: docSnap.data() as MarkerDoc }));
    return docs;
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      try {
        await fetchPages();
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [albumId]);

  // Preselect page or marker based on query parameters. We wait until
  // pages have loaded. Only one of p or m should be present; m will be
  // handled by DeeplinkHandler directly, so here we only consider p.
  useEffect(() => {
    if (pages.length === 0) return;
    const pageIndexParam = searchParams.get('p');
    if (pageIndexParam) {
      const index = parseInt(pageIndexParam, 10);
      if (!isNaN(index) && index >= 0 && index < pages.length) {
        setSelectedPage(pages[index].id);
      }
    }
  }, [pages, searchParams]);

  // When a page is selected, fetch markers and log scan
  useEffect(() => {
    const handlePageSelection = async () => {
      if (!selectedPage || !albumId) return;
      const markersList = await fetchMarkersForPage(selectedPage);
      setMarkers(markersList);
      // Record the scan (page-level). markerId is null at this stage
      await addDoc(collection(db, 'scans'), {
        userId: user ? user.uid : null,
        albumId,
        pageId: selectedPage,
        markerId: null,
        confidence: 1,
        deviceInfo: navigator.userAgent,
        createdAt: Timestamp.now(),
      } as ScanDoc);
      // If exactly one marker, open its media directly
      if (markersList.length === 1) {
        const marker = markersList[0];
        await addDoc(collection(db, 'scans'), {
          userId: user ? user.uid : null,
          albumId,
          pageId: selectedPage,
          markerId: marker.id,
          confidence: 1,
          deviceInfo: navigator.userAgent,
          createdAt: Timestamp.now(),
        } as ScanDoc);
        navigate(`/media/${marker.data.mediaId}`);
      }
    };
    handlePageSelection().catch((err) => setError(err.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPage]);

  const handleMarkerClick = async (markerId: string, mediaId: string) => {
    if (!albumId || !selectedPage) return;
    // Record the marker scan
    await addDoc(collection(db, 'scans'), {
      userId: user ? user.uid : null,
      albumId,
      pageId: selectedPage,
      markerId,
      confidence: 1,
      deviceInfo: navigator.userAgent,
      createdAt: Timestamp.now(),
    } as ScanDoc);
    navigate(`/media/${mediaId}`);
  };

  return (
    <div className="p-8">
      <h1 className="mb-4 text-2xl font-semibold">Scanner</h1>
      {error && <p className="mb-4 text-red-500">{error}</p>}
      {loading ? (
        <p>Loading…</p>
      ) : (
        <div className="space-y-6">
          <div>
            <h2 className="mb-2 text-lg font-medium">Select page</h2>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {pages.map(({ id, data }) => (
                <button
                  key={id}
                  onClick={() => setSelectedPage(id)}
                  className="rounded border bg-white p-2 shadow hover:bg-gray-50"
                >
                  <img src={data.thumbUrl} alt={`Page ${data.index}`} className="h-32 w-full rounded object-cover" />
                  <p className="mt-1 text-sm">Page {data.index + 1}</p>
                </button>
              ))}
            </div>
          </div>
          {selectedPage && markers.length > 1 && (
            <div>
              <h2 className="mb-2 text-lg font-medium">Select marker</h2>
              <div className="space-y-2">
                {markers.map(({ id, data }, idx) => (
                  <button
                    key={id}
                    onClick={() => handleMarkerClick(id, data.mediaId)}
                    className="block w-full rounded border bg-white p-3 text-left hover:bg-gray-50"
                  >
                    Marker {idx + 1}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ScannerPage;