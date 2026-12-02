import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { FamilyProvider } from './FamilyContext.jsx';
import { App } from './App.jsx';
import './styles.css';
import './motion.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <FamilyProvider>
      <App />
    </FamilyProvider>
  </StrictMode>,
);
