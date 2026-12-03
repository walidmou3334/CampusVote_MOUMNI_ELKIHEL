import { collection, doc, onSnapshot, query, orderBy, runTransaction, serverTimestamp } from 'firebase/firestore';
import { db } from './firebase';
export function watchEvents(callback, onError) {
  return onSnapshot(query(collection(db, 'Events'), orderBy('date', 'asc')), snapshot => {
    callback(snapshot.docs.map(item => ({ ...item.data(), id: item.id })));
  }, onError);
}
export function watchVote(eventId, uid, callback, onError) {
  return onSnapshot(doc(db, 'Events', eventId, 'Votes', uid), snapshot => callback(snapshot.exists() ? snapshot.data().vote : null), onError);
}
export async function castVote(eventId, uid, choice) {
  if (!['yes', 'no'].includes(choice)) throw new Error('Vote invalide.');
  const eventRef = doc(db, 'Events', eventId);
  const voteRef = doc(eventRef, 'Votes', uid);
  // Lecture avant écriture : Firestore relance la transaction en cas de concurrence.
  await runTransaction(db, async transaction => {
    const event = await transaction.get(eventRef);
    const vote = await transaction.get(voteRef);
    if (!event.exists()) throw new Error('Événement introuvable.');
    if (vote.exists()) throw new Error('Vous avez déjà voté pour cet événement.');
    const data = event.data();
    transaction.set(voteRef, { eventId, userId: uid, vote: choice, createdAt: serverTimestamp() });
    transaction.update(eventRef, {
      yesVotes: data.yesVotes + (choice === 'yes' ? 1 : 0),
      noVotes: data.noVotes + (choice === 'no' ? 1 : 0),
      updatedAt: serverTimestamp()
    });
  });
}
