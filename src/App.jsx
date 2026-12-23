import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import AppRoutes from './AppRoutes';
import ScrollToTop from './components/ScrollToTop';
import LeadPopup from './components/LeadPopup';
import HolidayEffects from './components/holiday/HolidayEffects';

function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <ScrollToTop />
        <AppRoutes />
        <LeadPopup />
        <HolidayEffects />
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
