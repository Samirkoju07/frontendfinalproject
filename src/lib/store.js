// lib/store.js
import { configureStore, combineReducers } from '@reduxjs/toolkit'; 
import authReducer from './features/authSlice';
import { persistReducer, persistStore } from 'redux-persist';
import storage from 'redux-persist/lib/storage'; 


const persistConfig = {
  key: 'root', 
  storage, 
  whitelist: ['auth'], 

};

const rootReducer = combineReducers({
  auth: authReducer,

});


const persistedReducer = persistReducer(persistConfig, rootReducer);

export const makeStore = () => {
  const store = configureStore({
    reducer: persistedReducer,
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({
        serializableCheck: {
          ignoredActions: [
            'persist/PERSIST',
            'persist/REHYDRATE',
          ],
   
        },
      }),
    devTools: process.env.NODE_ENV !== 'production',
  });


  return store;
};
