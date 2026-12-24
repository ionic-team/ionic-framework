<template>
  <ion-page v-if="ready" data-pageid="late-render-delayed">
    <ion-content>
      <p>Delayed</p>
    </ion-content>
  </ion-page>
</template>

<script lang="ts">
import { IonContent, IonPage } from '@ionic/vue';
import { defineComponent, ref } from 'vue';

/**
 * Renders its <ion-page> after a delay, like a page waiting on data.
 */
export default defineComponent({
  components: { IonContent, IonPage },
  setup() {
    const ready = ref(false);
    setTimeout(() => (ready.value = true), 1500);
    return { ready };
  }
});
</script>
