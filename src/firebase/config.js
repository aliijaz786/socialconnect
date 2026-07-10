import auth from '@react-native-firebase/auth';
import firestore from '@react-native-firebase/firestore';
import storage from '@react-native-firebase/storage';
import messaging from '@react-native-firebase/messaging';

// Using the recommended way to access services in v21+
export const authService = auth();
export const db = firestore();
export const storageService = storage();
export const messagingService = messaging();
export const messagingModule = messaging;
export const FieldValue = firestore.FieldValue;

export default {
  authService,
  db,
  storageService,
  messagingService,
  messagingModule,
  FieldValue,
};
