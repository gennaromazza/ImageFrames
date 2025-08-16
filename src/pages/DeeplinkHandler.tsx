import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { db, collection, getDocs, addDoc, Timestamp } from '../firebase';
import type { MarkerDoc, PageDoc, ScanDoc } from '../types';

/**
 * DeeplinkHandler processes deeplink or QR URLs. It follows the canonical
 * patterns described in §5 and §6. If a markerId is provided via the
 * query parameter `m` the associated media is opened directly and a
 * scan document is recorded. Otherwise the user is redirected to the
 * scanner for the specified album. For guests the scan logs have
 * userId=null.
 */
const DeeplinkHandler: React.FC = () => {
  const { albumId } = useParams<{ albumId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const processDeeplink = async () => {
      if (!albumId) return;
      const markerId = searchParams.get('m');
      const pageIndex = searchParams.get('p');
      try {
        if (markerId) {
          // Search for marker across all pages of the album to resolve mediaId
          const pagesSnap = await getDocs(collection(db, 'albums', albumId, 'pages'));
          for (const pageDoc of pagesSnap.docs) {
            const markersRef = collection(db, 'albums', albumId, 'pages', pageDoc.id, 'markers');
            const markersSnap = await getDocs(markersRef);
            for (const markerDoc of markersSnap.docs) {
              if (markerDoc.id === markerId) {
                const marker = markerDoc.data() as MarkerDoc;
                // Log scan for pageId and markerId
                await addDoc(collection(db, 'scans'), {
                  userId: null,
                  albumId,
                  pageId: pageDoc.id,
                  markerId: markerDoc.id,
                  confidence: 1,
                  deviceInfo: navigator.userAgent,
                  createdAt: Timestamp.now(),
                } as ScanDoc);
                navigate(`/media/${marker.mediaId}`);
                return;
              }
            }
          }
          // If not found
          setError('Marker not found');
        } else {
          // Redirect to scanner with optional page index
          const search = pageIndex ? `?p=${pageIndex}` : '';
          navigate(`/scan/${albumId}${search}`);
        }
      } catch (err: any) {
        setError(err.message);
      }
    };
    processDeeplink();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [albumId]);

  return error ? <div className="p-8 text-red-500">{error}</div> : <div className="p-8">Processing…</div>;
};

export default DeeplinkHandler;