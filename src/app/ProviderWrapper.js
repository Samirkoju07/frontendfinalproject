// app/ProviderWrapper.js
'use client'; // This must be a client component

import { Provider } from 'react-redux';
import { makeStore } from '@/lib/store';
import { useRef } from 'react';

// --- Redux-Persist Imports ---
import { PersistGate } from 'redux-persist/integration/react';
import { persistStore } from 'redux-persist'; // <-- Import persistStore

export default function ProviderWrapper({ children }) {
  // Use useRef to ensure the store and persistor are created only once per component instance.
  const storeRef = useRef();
  const persistorRef = useRef(); // <-- Also need a ref to hold the persistor instance

  if (!storeRef.current) {
    // Create the store instance the first time this renders
    storeRef.current = makeStore();
    // --- Create the persistor instance based on the store ---
    persistorRef.current = persistStore(storeRef.current);

    // Optional: Dispatch an action to load initial data or check auth status
    // Note: With PersistGate, checkAuthStatus is typically dispatched in AuthInitializer
    // which is rendered *inside* the PersistGate, ensuring the state is rehydrated first.
    // storeRef.current.dispatch(someInitialAction());
  }

  return (
    // --- Wrap the Provider and children with PersistGate ---
    <Provider store={storeRef.current}>
      <PersistGate loading={null} persistor={persistorRef.current}>
        {/*
          'loading={null}' means show nothing while rehydrating.
          You could replace null with a loading spinner component if desired.
        */}
        {children} {/* Your app content, including AuthInitializer */}
      </PersistGate>
    </Provider>
  );
}