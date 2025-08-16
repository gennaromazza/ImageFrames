import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  db,
  collection,
  getDocs,
  addDoc,
  updateDoc,
  doc,
  Timestamp,
} from '../firebase';
import { useAuth } from '../auth/AuthProvider';
import type { AlbumDoc } from '../types';

/**
 * AlbumsPage lists all albums in the system and provides CRUD operations
 * for staff. Albums are created with isPublished=false by default and
 * become publicly available only when published. Generating the
 * deeplink simply displays the canonical URL for copying.
 */
const AlbumsPage: React.FC = () => {
  const { user } = useAuth();
  const [albums, setAlbums] = useState<{ id: string; data: AlbumDoc }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // New album form state
  const [showNewForm, setShowNewForm] = useState(false);
  const [title, setTitle] = useState('');
  const [brideName, setBrideName] = useState('');
  const [groomName, setGroomName] = useState('');
  const [eventDate, setEventDate] = useState('');

  const fetchAlbums = async () => {
    setLoading(true);
    const snap = await getDocs(collection(db, 'albums'));
    const docs: { id: string; data: AlbumDoc }[] = [];
    snap.forEach((docSnap) => {
      docs.push({ id: docSnap.id, data: docSnap.data() as AlbumDoc });
    });
    // Sort albums by createdAt descending
    docs.sort((a, b) => (b.data.createdAt?.toMillis?.() || 0) - (a.data.createdAt?.toMillis?.() || 0));
    setAlbums(docs);
    setLoading(false);
  };

  useEffect(() => {
    fetchAlbums().catch((err) => setError(err.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreateAlbum = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !eventDate) {
      setError('Title and event date are required');
      return;
    }
    try {
      const newAlbum: AlbumDoc = {
        title,
        brideName,
        groomName,
        eventDate: Timestamp.fromDate(new Date(eventDate)),
        coverThumbUrl: '',
        isPublished: false,
        deeplinkCode: '',
        createdBy: user?.uid || '',
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      };
      await addDoc(collection(db, 'albums'), newAlbum);
      // Reset form
      setTitle('');
      setBrideName('');
      setGroomName('');
      setEventDate('');
      setShowNewForm(false);
      await fetchAlbums();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const togglePublish = async (albumId: string, current: boolean) => {
    await updateDoc(doc(db, 'albums', albumId), {
      isPublished: !current,
      updatedAt: Timestamp.now(),
    });
    await fetchAlbums();
  };

  return (
    <div className="p-8">
      <h1 className="mb-4 text-2xl font-semibold">Albums</h1>
      {error && <p className="mb-4 text-red-500">{error}</p>}
      <button
        onClick={() => setShowNewForm(!showNewForm)}
        className="mb-4 rounded bg-green-600 px-4 py-2 text-white hover:bg-green-700"
      >
        {showNewForm ? 'Cancel' : 'New Album'}
      </button>
      {showNewForm && (
        <form onSubmit={handleCreateAlbum} className="mb-6 space-y-4 rounded border p-4">
          <div>
            <label className="block text-sm font-medium">Title</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1 w-full rounded border px-3 py-2 focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Bride name</label>
            <input
              type="text"
              value={brideName}
              onChange={(e) => setBrideName(e.target.value)}
              className="mt-1 w-full rounded border px-3 py-2 focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Groom name</label>
            <input
              type="text"
              value={groomName}
              onChange={(e) => setGroomName(e.target.value)}
              className="mt-1 w-full rounded border px-3 py-2 focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Event date</label>
            <input
              type="date"
              required
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              className="mt-1 w-full rounded border px-3 py-2 focus:border-blue-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
          >
            Create
          </button>
        </form>
      )}
      {loading ? (
        <p>Loading albums…</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {albums.map(({ id, data }) => (
            <div key={id} className="rounded border bg-white p-4 shadow">
              <h3 className="mb-2 text-lg font-semibold">{data.title}</h3>
              <p className="text-sm text-gray-500">
                {data.brideName} &amp; {data.groomName}
              </p>
              <p className="text-sm text-gray-500">
                {data.eventDate?.toDate?.().toLocaleDateString()}
              </p>
              <p className="mt-2 text-sm">
                Published: <span className={data.isPublished ? 'text-green-600' : 'text-red-600'}>{
                  data.isPublished ? 'Yes' : 'No'
                }</span>
              </p>
              <div className="mt-2 space-x-2">
                <button
                  onClick={() => togglePublish(id, data.isPublished)}
                  className="rounded bg-indigo-600 px-3 py-1 text-sm text-white hover:bg-indigo-700"
                >
                  {data.isPublished ? 'Unpublish' : 'Publish'}
                </button>
                <Link
                  to={`/dashboard/albums/${id}/pages`}
                  className="rounded bg-blue-600 px-3 py-1 text-sm text-white hover:bg-blue-700"
                >
                  Pages
                </Link>
                {/* Display canonical deeplink for copying */}
                <button
                  onClick={() => {
                    const url = `${window.location.origin}/imageframes/a/${id}`;
                    navigator.clipboard.writeText(url);
                    alert('Deeplink copied to clipboard: ' + url);
                  }}
                  className="rounded bg-gray-600 px-3 py-1 text-sm text-white hover:bg-gray-700"
                >
                  Copy Deeplink
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AlbumsPage;