import { MotionConfig } from 'framer-motion';
import { HomePage } from './pages/HomePage';

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <HomePage />
    </MotionConfig>
  );
}

export default App;
