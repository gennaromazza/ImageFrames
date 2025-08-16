import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  db,
  storage,
  collection,
  getDocs,
  addDoc,
  doc,
  setDoc,
  ref,
  uploadBytes,
  getDownloadURL,
  Timestamp,
} from '../firebase';
import type { PageDoc } from '../types';

/**
 * PagesPage lists all pages of a given album and allows staff to add new
 * pages. Each page consists of a source image and a thumbnail. Files
 * are uploaded to the canonical Storage paths defined in the spec.
 */
const PagesPage: React.FC = () => {
  const { albumId } = useParams<{ albumId: string }>();
  const [pages, setPages] = useState<{ id: string; data: PageDoc }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [thumbFile, setThumbFile] = useState<File | null>(null);

  const fetchPages = async () => {
    if (!albumId) return;
    setLoading(true);
    const pagesRef = collection(db, 'albums', albumId, 'pages');
    const snap = await getDocs(pagesRef);
    const docs: { id: string; data: PageDoc }[] = [];
    snap.forEach((docSnap) => {
      docs.push({ id: docSnap.id, data: docSnap.data() as PageDoc });
    });
    // Sort by index ascending
    docs.sort((a, b) => a.data.index - b.data.index);
    setPages(docs);
    setLoading(false);
  };

  useEffect(() => {
    fetchPages().catch((err) => setError(err.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [albumId]);

  const handleAddPage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!albumId || !sourceFile || !thumbFile) {
      setError('Both source and thumbnail images are required');
      return;
    }
    try {
      // Create page document with placeholder values to reserve an ID
      const pagesRef = collection(db, 'albums', albumId, 'pages');
      const newPageRef = await addDoc(pagesRef, {
        index: pages.length,
        sourceUrl: '',
        thumbUrl: '',
      } as PageDoc);
      const pageId = newPageRef.id;
      // Upload files to Storage
      const sourcePath = `albums/${albumId}/pages/${pageId}/source.jpg`;
      const thumbPath = `albums/${albumId}/pages/${pageId}/thumb.jpg`;
      const sourceRef = ref(storage, sourcePath);
      const thumbRef = ref(storage, thumbPath);
      await uploadBytes(sourceRef, sourceFile);
      await uploadBytes(thumbRef, thumbFile);
      const sourceUrl = await getDownloadURL(sourceRef);
      const thumbUrl = await getDownloadURL(thumbRef);
      // Update the page document with the URLs
      await setDoc(newPageRef, {
        index: pages.length,
        sourceUrl,
        thumbUrl,
      } as PageDoc);
      setSourceFile(null);
      setThumbFile(null);
      await fetchPages();
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="p-8">
      <h1 className="mb-4 text-2xl font-semibold">Pages</h1>
      {error && <p className="mb-4 text-red-500">{error}</p>}
      <form onSubmit={handleAddPage} className="mb-6 rounded border p-4">
          <h2 className="mb-2 font-medium">Add new page</h2>
          <div className="mb-2">
            <label className="block text-sm font-medium">Source image (jpg)</label>
            <input
              type="file"
              accept="image/jpeg,image/jpg"
              required
              onChange={(e) => setSourceFile(e.target.files?.[0] || null)}
              className="mt-1 block w-full text-sm file:rounded file:border file:bg-blue-50 file:px-3 file:py-2"
            />
          </div>
          <div className="mb-2">
            <label className="block text-sm font-medium">Thumbnail image (jpg)</label>
            <input
              type="file"
              accept="image/jpeg,image/jpg"
              required
              onChange={(e) => setThumbFile(e.target.files?.[0] || null)}
              className="mt-1 block w-full text-sm file:rounded file:border file:bg-blue-50 file:px-3 file:py-2"
            />
          </div>
          <button
            type="submit"
            className="mt-2 rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
          >
            Upload
          </button>
      </form>
      {loading ? (
        <p>Loading pages…</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {pages.map(({ id, data }) => (
            <div key={id} className="rounded border bg-white p-4 shadow">
              <img
                src={data.thumbUrl}
                alt={`Page ${data.index}`}
                className="mb-2 h-48 w-full rounded object-cover"
              />
              <p className="mb-2 text-sm">Index: {data.index}</p>
              <Link
                to={`/dashboard/albums/${albumId}/pages/${id}/edit`}
                className="rounded bg-blue-600 px-3 py-1 text-sm text-white hover:bg-blue-700"
              >
                Edit
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default PagesPage;