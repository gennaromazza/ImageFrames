/**
 * Firebase configuration and initialisation.
 *
 * This module centralises the configuration of Firebase services. The
 * configuration values are copied verbatim from the specification (§8)
 * and should not be altered unless the backend project changes. The
 * Firestore, Auth and Storage services are exported for use throughout
 * the application.
 */
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  addDoc,
  setDoc,
  updateDoc,
  Timestamp,
} from 'firebase/firestore';
import {
  getStorage,
  ref,
  uploadBytes,
  getDownloadURL,
} from 'firebase/storage';

// Canonical Firebase config from the documentation (§8)
const firebaseConfig = {
  apiKey: 'AIzaSyA_H3W2xYXnpfTsriXlwDzJgx_ocZ-91Eg',
  authDomain: 'imageframes-25a7d.firebaseapp.com',
  projectId: 'imageframes-25a7d',
  storageBucket: 'imageframes-25a7d.firebasestorage.app',
  messagingSenderId: '119294169074',
  appId: '1:119294169074:web:542ac67975507737a5656b',
  measurementId: 'G-R2HKGLPY7D',
};

// Initialise Firebase app
const app = initializeApp(firebaseConfig);

// Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  addDoc,
  setDoc,
  updateDoc,
  Timestamp,
  ref,
  uploadBytes,
  getDownloadURL,
};

export type { User };