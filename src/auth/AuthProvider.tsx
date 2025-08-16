import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  auth,
  db,
  collection,
  doc,
  getDoc,
  setDoc,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  Timestamp,
  User,
} from '../firebase';
import type { UserDoc, Role } from '../types';

interface AuthContextValue {
  /** Firebase User object or null when unauthenticated. */
  user: User | null;
  /** User document retrieved from Firestore. Null until loaded. */
  profile: UserDoc | null;
  /** True while authentication state is being resolved. */
  loading: boolean;
  /** Sign in existing user via email and password. */
  signIn: (email: string, password: string) => Promise<void>;
  /** Create a new user. Assigns default role 'enduser'. */
  register: (
    displayName: string,
    email: string,
    password: string
  ) => Promise<void>;
  /** Sign out of the current session. */
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserDoc | null>(null);
  const [loading, setLoading] = useState(true);

  // Load or create the user profile from Firestore
  const fetchUserDoc = async (uid: string) => {
    const userRef = doc(db, 'users', uid);
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      setProfile(snap.data() as UserDoc);
    } else {
      // Create a default enduser profile if not existing
      const newDoc: UserDoc = {
        displayName: user?.displayName || '',
        email: user?.email || '',
        role: 'enduser',
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      };
      await setDoc(userRef, newDoc);
      setProfile(newDoc);
    }
  };

  useEffect(() => {
    // Listen for auth changes
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        await fetchUserDoc(firebaseUser.uid);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signIn = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
  };

  const register = async (displayName: string, email: string, password: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    const createdUser = cred.user;
    if (createdUser) {
      // Create the user document with default role 'enduser'.
      const userRef = doc(db, 'users', createdUser.uid);
      const newDoc: UserDoc = {
        displayName,
        email,
        role: 'enduser',
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
      };
      await setDoc(userRef, newDoc);
      await fetchUserDoc(createdUser.uid);
    }
  };

  const signOutUser = async () => {
    await firebaseSignOut(auth);
  };

  const value: AuthContextValue = {
    user,
    profile,
    loading,
    signIn,
    register,
    signOut: signOutUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextValue => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};