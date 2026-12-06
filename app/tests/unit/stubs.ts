import { defineComponent, h } from 'vue';

// Lightweight replacements for Ionic components, so views can be rendered in jsdom.
const slotStub = (name: string, tag = 'div') => defineComponent({
  name,
  setup(_props, { slots }) {
    return () => h(tag, { class: `stub-${name}` }, slots.default?.());
  },
});

export const ionicStubs = {
  IonPage: slotStub('IonPage'),
  IonHeader: slotStub('IonHeader'),
  IonToolbar: slotStub('IonToolbar'),
  IonContent: slotStub('IonContent'),
  IonList: slotStub('IonList'),
  IonListHeader: slotStub('IonListHeader'),
  IonItem: slotStub('IonItem'),
  IonButtons: slotStub('IonButtons'),
  IonButton: slotStub('IonButton', 'button'),
  IonFooter: slotStub('IonFooter'),
  IonIcon: slotStub('IonIcon', 'span'),
};
