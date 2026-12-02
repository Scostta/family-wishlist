import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { FamilyProvider } from './FamilyContext.jsx';
import { App } from './App.jsx';
import { FAMILY_NAME } from './lib/text.js';
import './styles.css';
import './motion.css';

if (FAMILY_NAME) document.title = `Amigo invisible · ${FAMILY_NAME}`;

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <FamilyProvider>
      <App />
    </FamilyProvider>
  </StrictMode>,
);
