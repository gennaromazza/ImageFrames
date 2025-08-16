import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { db, doc, getDoc } from '../firebase';
import type { MediaDoc } from '../types';

/**
 * MediaPage displays a media resource referenced by its ID. Depending on
 * the type of media the page renders either a native HTML video tag or
 * an iframe for third‑party providers such as YouTube and Vimeo.
 */
const MediaPage: React.FC = () => {
  const { mediaId } = useParams<{ mediaId: string }>();
  const [media, setMedia] = useState<MediaDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadMedia = async () => {
      if (!mediaId) return;
      setLoading(true);
      try {
        const snap = await getDoc(doc(db, 'media', mediaId));
        if (snap.exists()) {
          setMedia(snap.data() as MediaDoc);
        } else {
          setError('Media not found');
        }
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    loadMedia();
  }, [mediaId]);

  if (loading) return <div className="p-8">Loading…</div>;
  if (error) return <div className="p-8 text-red-500">{error}</div>;
  if (!media) return <div className="p-8">Media not found</div>;

  return (
    <div className="p-8">
      <h1 className="mb-4 text-2xl font-semibold">Media</h1>
      {media.type === 'video' && (
        <video controls className="w-full max-w-xl rounded">
          <source src={media.target} type="video/mp4" />
          Your browser does not support the video tag.
        </video>
      )}
      {(media.type === 'youtube' || media.type === 'vimeo') && (
        <div className="relative h-0 overflow-hidden pb-[56.25%]">{/* 16:9 aspect ratio */}
          <iframe
            src={media.target}
            className="absolute left-0 top-0 h-full w-full rounded"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            title="Embedded media"
          ></iframe>
        </div>
      )}
    </div>
  );
};

export default MediaPage;