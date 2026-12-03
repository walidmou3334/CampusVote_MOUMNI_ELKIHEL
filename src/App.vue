<script setup>
import { ref, shallowRef, computed, onMounted, onUnmounted } from 'vue';
import { onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendEmailVerification, signOut, reload, getIdToken } from 'firebase/auth';
import { auth, configured, domain, universityEmail, errorMessage } from './firebase';
import { watchEvents } from './events';
import EventCard from './components/EventCard.vue';
const user = shallowRef(null), verified = ref(false), booting = ref(configured), loading = ref(false);
const email = ref(''), password = ref(''), mode = ref('login'), busy = ref(false), error = ref(''), notice = ref('');
const events = ref([]), eventError = ref(''), search = ref('');
let stopAuth, stopEvents;
const visibleEvents = computed(() => events.value.filter(e => `${e.title} ${e.description}`.toLowerCase().includes(search.value.trim().toLowerCase())));
const allVotes = computed(() => events.value.reduce((sum,e) => sum + e.yesVotes + e.noVotes, 0));
function syncUser(value) {
  stopEvents?.(); stopEvents = null; events.value = []; eventError.value = ''; loading.value = false;
  user.value = value; verified.value = Boolean(value?.emailVerified && universityEmail(value.email));
  if (verified.value) {
    loading.value = true;
    stopEvents = watchEvents(items => { events.value = items; loading.value = false; }, e => { eventError.value = errorMessage(e); loading.value = false; });
  }
}
onMounted(() => {
  if (configured) stopAuth = onAuthStateChanged(auth, value => { syncUser(value); booting.value = false; }, e => { error.value = errorMessage(e); booting.value = false; });
});
onUnmounted(() => { stopAuth?.(); stopEvents?.(); });
function switchMode(value) { mode.value = value; error.value = ''; notice.value = ''; }
async function submit() {
  error.value = ''; notice.value = '';
  if (!universityEmail(email.value)) { error.value = `Utilisez une adresse @${domain}.`; return; }
  busy.value = true;
  try {
    const address = email.value.trim().toLowerCase();
    if (mode.value === 'register') {
      const result = await createUserWithEmailAndPassword(auth, address, password.value);
      await sendEmailVerification(result.user);
      notice.value = 'Un lien de vérification a été envoyé. Consultez votre boîte mail.';
    } else await signInWithEmailAndPassword(auth, address, password.value);
    password.value = '';
  } catch (e) { error.value = errorMessage(e); }
  finally { busy.value = false; }
}
async function confirmEmail() {
  busy.value = true; error.value = ''; notice.value = '';
  try {
    await reload(auth.currentUser);
    await getIdToken(auth.currentUser, true);
    syncUser(auth.currentUser);
    if (!verified.value) error.value = 'Adresse non vérifiée. Cliquez d’abord sur le lien reçu par e-mail.';
  } catch (e) { error.value = errorMessage(e); }
  finally { busy.value = false; }
}
async function resend() {
  busy.value = true; error.value = ''; notice.value = '';
  try { await sendEmailVerification(auth.currentUser); notice.value = 'Lien de vérification envoyé.'; }
  catch (e) { error.value = errorMessage(e); }
  finally { busy.value = false; }
}
async function logout() {
  try { await signOut(auth); error.value = ''; notice.value = ''; search.value = ''; password.value = ''; }
  catch(e) { error.value = errorMessage(e); }
}
</script>
<template>
  <header class="topbar"><div class="shell nav"><a href="/" class="brand"><span class="logo" aria-hidden="true">CV</span>Campus<span>Vote</span></a><div class="nav-right"><span v-if="user" class="user-email">{{ user.email }}</span><span v-else class="campus-tag">ENSAS · Vie étudiante</span><button v-if="user" class="outline" @click="logout">Déconnexion</button></div></div></header>
  <main v-if="!configured" class="shell setup"><p class="eyebrow">INSTALLATION</p><h1>Connectez votre projet Firebase</h1><p>Copiez <code>.env.example</code> vers <code>.env</code>, renseignez les paramètres Firebase puis relancez Vite.</p><p>Consultez le fichier README.md pour la configuration et le déploiement.</p></main>
  <main v-else-if="booting" class="shell setup" aria-live="polite">Chargement de l'application…</main>
  <main v-else-if="!user" class="shell auth-layout">
    <section class="intro"><p class="eyebrow">LA VOIX DU CAMPUS</p><h1>Votre avis.<br>Votre campus.</h1><p>Découvrez les prochains événements universitaires et participez aux décisions de la communauté étudiante.</p><div class="intro-bottom"><div><strong>01</strong><span>Connectez-vous</span></div><div><strong>02</strong><span>Découvrez</span></div><div><strong>03</strong><span>Votez</span></div></div></section>
    <section class="auth-panel"><p class="eyebrow">ESPACE ÉTUDIANT</p><h2>{{ mode === 'login' ? 'Bon retour !' : 'Créer un compte' }}</h2><p>Utilisez votre adresse universitaire.</p><div class="tabs"><button :class="{active:mode==='login'}" @click="switchMode('login')">Connexion</button><button :class="{active:mode==='register'}" @click="switchMode('register')">Inscription</button></div>
      <form @submit.prevent="submit"><label for="email">Adresse e-mail</label><input id="email" v-model="email" type="email" :placeholder="`prenom.nom@${domain}`" autocomplete="email" required><label for="password">Mot de passe</label><input id="password" v-model="password" type="password" :autocomplete="mode==='login'?'current-password':'new-password'" minlength="6" required placeholder="6 caractères minimum"><p v-if="error" class="alert error" role="alert">{{ error }}</p><button class="primary" :disabled="busy">{{ busy ? 'Veuillez patienter…' : mode==='login'?'Se connecter':'S’inscrire' }}</button></form><p class="auth-note">Accès réservé aux adresses @{{ domain }} vérifiées.</p>
    </section>
  </main>
  <main v-else-if="!verified" class="shell setup verify"><p class="eyebrow">SÉCURITÉ DU COMPTE</p><h1>Vérifiez votre adresse e-mail</h1><p>Pour accéder aux événements, ouvrez le lien de vérification envoyé à {{ user.email }}.</p><p v-if="!universityEmail(user.email)" class="alert error">Cette adresse ne correspond pas au domaine universitaire autorisé.</p><p v-if="error" class="alert error" role="alert">{{ error }}</p><p v-if="notice" class="alert success" role="status">{{ notice }}</p><div class="verify-actions"><button class="primary" :disabled="busy" @click="confirmEmail">J'ai vérifié mon e-mail</button><button class="outline" :disabled="busy || !universityEmail(user.email)" @click="resend">Renvoyer le lien</button></div></main>
  <main v-else class="shell dashboard"><section class="hero"><div><p class="eyebrow">COMMUNAUTÉ ENSAS</p><h1>À vous de voter.</h1><p>Faites entendre votre voix et choisissez les prochains événements du campus.</p></div><div class="live"><span></span> Résultats en direct</div></section><section class="stats"><div><span>Événements proposés</span><strong>{{ events.length }}</strong></div><div><span>Votes enregistrés</span><strong>{{ allVotes }}</strong></div><div><span>Statut du compte</span><strong class="verified">Vérifié</strong></div></section><section class="events-head"><div><p class="eyebrow">AGENDA DU CAMPUS</p><h2>Événements</h2></div><input v-model="search" type="search" aria-label="Rechercher un événement" placeholder="Rechercher un événement…"></section><p v-if="error" class="alert error" role="alert">{{ error }}</p><p v-if="eventError" class="alert error" role="alert">{{ eventError }}</p><p v-else-if="loading" role="status">Chargement des événements…</p><p v-else-if="!visibleEvents.length" class="empty">{{ search ? 'Aucun résultat.' : 'Aucun événement pour le moment.' }}</p><div class="events-grid"><EventCard v-for="event in visibleEvents" :key="event.id" :event="event" :uid="user.uid" /></div></main>
  <footer class="shell footer">CampusVote · Projet universitaire — Vue.js & Firebase</footer>
</template>
