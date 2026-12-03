<script setup>
import { computed, ref, watch, onUnmounted } from 'vue';
import { castVote, watchVote } from '../events';
import { errorMessage } from '../firebase';
const props = defineProps({ event: { type: Object, required: true }, uid: { type: String, required: true } });
const voted = ref(null), ready = ref(false), busy = ref(false), error = ref('');
let stop;
watch(() => [props.event.id, props.uid], ([id, uid]) => {
  stop?.(); voted.value = null; ready.value = false; error.value = '';
  stop = watchVote(id, uid, value => { voted.value = value; ready.value = true; }, e => { error.value = errorMessage(e); });
}, { immediate: true });
onUnmounted(() => stop?.());
const total = computed(() => props.event.yesVotes + props.event.noVotes);
const yesPercent = computed(() => total.value ? Math.round(props.event.yesVotes / total.value * 100) : 0);
const date = computed(() => {
  const raw = props.event.date;
  const d = raw?.toDate ? raw.toDate() : new Date(raw);
  return Number.isNaN(d.getTime()) ? 'Date à confirmer' : new Intl.DateTimeFormat('fr-MA', { dateStyle:'long', timeStyle:'short', timeZone:'Africa/Casablanca' }).format(d);
});
async function vote(choice) {
  if (!ready.value || voted.value || busy.value) return;
  busy.value = true; error.value = '';
  try { await castVote(props.event.id, props.uid, choice); voted.value = choice; }
  catch (e) { error.value = errorMessage(e); }
  finally { busy.value = false; }
}
</script>
<template>
  <article class="event-card">
    <div class="event-cover" :class="event.theme || 'indigo'">
      <img v-if="event.img" :src="event.img" alt="" @error="$event.target.style.display='none'">
      <span class="cover-label">CAMPUS / {{ event.category || 'ÉVÉNEMENT' }}</span>
      <span class="price">{{ event.isFree ? 'Gratuit' : `${event.Price} MAD` }}</span>
    </div>
    <div class="event-body">
      <p class="eyebrow date">{{ date }}</p>
      <h2>{{ event.title }}</h2><p class="description">{{ event.description }}</p>
      <div class="result-label"><span>Résultats du vote</span><strong>{{ total }} vote(s)</strong></div>
      <div class="bar" role="img" :aria-label="`Yes : ${event.yesVotes}, No : ${event.noVotes}`"><span v-if="total" :style="{width: yesPercent + '%'}"></span><i v-if="total" :style="{width: (100-yesPercent) + '%'}"></i></div>
      <div class="result-label counts"><span>Yes · {{ event.yesVotes }}</span><span>No · {{ event.noVotes }}</span></div>
      <div class="vote-buttons">
        <button class="yes" :class="{chosen:voted==='yes'}" :disabled="!ready || busy || !!voted" @click="vote('yes')">Yes <span v-if="voted==='yes'">✓</span></button>
        <button class="no" :class="{chosen:voted==='no'}" :disabled="!ready || busy || !!voted" @click="vote('no')">No <span v-if="voted==='no'">✓</span></button>
      </div>
      <p class="vote-status" aria-live="polite">{{ busy ? 'Enregistrement…' : voted ? 'Votre vote a été enregistré.' : ready ? 'Un seul vote par étudiant.' : 'Vérification du vote…' }}</p>
      <p v-if="error" class="alert error" role="alert">{{ error }}</p>
    </div>
  </article>
</template>
