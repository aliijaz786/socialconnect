import React, { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';
import { store } from './src/redux/store';
import AppNavigator from './src/navigation/AppNavigator';
import { authService } from './src/firebase/config';
import { setUser } from './src/redux/slices/authSlice';

const App = () => {
  useEffect(() => {
    const subscriber = authService.onAuthStateChanged((user) => {
      if (user) {
        store.dispatch(setUser({
          uid: user.uid,
          email: user.email,
          displayName: user.displayName,
        }));
      } else {
        store.dispatch(setUser(null));
      }
    });
    return () => subscriber();
  }, []);

  return (
    <Provider store={store}>
      <SafeAreaProvider>
        <AppNavigator />
      </SafeAreaProvider>
    </Provider>
  );
};

export default App;
