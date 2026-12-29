<template>
  <ion-page :data-pageid="pageId" :class="{ 'dynamic-class': active }">
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button></ion-back-button>
        </ion-buttons>
        <ion-title>{{ pageId }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <ion-button id="go-to-b" router-link="/dynamic-class/b">Go to B</ion-button>
      <ion-button id="toggle-class" @click="active = !active">Toggle class</ion-button>
    </ion-content>
  </ion-page>
</template>

<script lang="ts">
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonPage,
  IonTitle,
  IonToolbar
} from '@ionic/vue';
import { defineComponent, ref } from 'vue';
import { useRoute } from 'vue-router';

// Shared by both pages, so toggling it also changes the class on the hidden one.
const active = ref(false);

export default defineComponent({
  components: {
    IonBackButton,
    IonButton,
    IonButtons,
    IonContent,
    IonHeader,
    IonPage,
    IonTitle,
    IonToolbar
  },
  setup() {
    const pageId = `dynamic-class-${useRoute().path.split('/').pop()}`;
    return { active, pageId };
  }
});
</script>
