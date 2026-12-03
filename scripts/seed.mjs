import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
const projectId = process.argv[2];
if (!projectId) { console.error('Usage : npm run seed -- ID_DU_PROJET'); process.exit(1); }
initializeApp({ credential: applicationDefault(), projectId });
const db = getFirestore();
const examples = [
  { id:'concert', title:'Concert de fin d’année', description:'Une soirée musicale pour réunir les étudiants et célébrer la vie du campus.', category:'Culture', theme:'indigo', img:'/images/concert.svg', date:'2027-01-15T18:00:00+01:00', isFree:false, Price:100 },
  { id:'hackathon', title:'Hackathon Innovation', description:'48 heures pour imaginer, coder et présenter des solutions innovantes en équipe.', category:'Technologie', theme:'teal', img:'/images/hackathon.svg', date:'2027-01-22T09:00:00+01:00', isFree:true, Price:0 },
  { id:'sport', title:'Tournoi inter-filières', description:'Participez à une journée sportive et encouragez les équipes de votre filière.', category:'Sport', theme:'amber', img:'/images/sport.svg', date:'2027-02-06T10:00:00+01:00', isFree:true, Price:0 }
];
for (const {id, date, ...data} of examples) {
  const target = db.collection('Events').doc(id);
  try {
    await target.create({ ...data, date: Timestamp.fromDate(new Date(date)), yesVotes:0, noVotes:0, createdAt:Timestamp.now(), updatedAt:Timestamp.now() });
    console.log('Créé :', id);
  } catch(e) {
    if (e.code === 6 || e.code === 'already-exists') console.log('Déjà présent, conservé :', id);
    else throw e;
  }
}
