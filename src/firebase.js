import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};
export const configured = Boolean(config.apiKey && config.authDomain && config.projectId && config.appId);
const app = configured ? initializeApp(config) : null;
export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;
export const domain = (import.meta.env.VITE_UNIVERSITY_DOMAIN || 'uca.ac.ma').toLowerCase().trim();
export const universityEmail = email => {
  const parts = (email || '').trim().toLowerCase().split('@');
  return parts.length === 2 && parts[0].length > 0 && parts[1] === domain;
};
export function errorMessage(error) {
  const messages = {
    'auth/invalid-credential': 'Adresse e-mail ou mot de passe incorrect.',
    'auth/email-already-in-use': 'Cette adresse est déjà utilisée.',
    'auth/weak-password': 'Le mot de passe doit contenir au moins 6 caractères.',
    'auth/invalid-email': 'Adresse e-mail invalide.',
    'auth/too-many-requests': 'Trop de tentatives. Réessayez plus tard.',
    'auth/network-request-failed': 'Connexion réseau indisponible.',
    'permission-denied': 'Accès refusé. Vérifiez votre e-mail et les règles Firestore.',
    'unavailable': 'Service indisponible. Réessayez.'
  };
  return messages[error.code] || error.message || 'Une erreur est survenue.';
}
