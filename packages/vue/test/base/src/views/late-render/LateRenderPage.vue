<template>
  <ion-page :data-pageid="pageId">
    <ion-content>
      <p>{{ pageId }}</p>
    </ion-content>
  </ion-page>
</template>

<script lang="ts">
import { IonContent, IonPage } from '@ionic/vue';
import { defineComponent } from 'vue';
import { useRoute } from 'vue-router';

export default defineComponent({
  components: { IonContent, IonPage },
  setup() {
    const pageId = `late-render-${useRoute().path.split('/').pop()}`;
    return { pageId };
  }
});
</script>
