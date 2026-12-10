import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { AuthModal } from '../components/AuthModal';
import { CtaAndFooter } from '../components/CtaAndFooter';
import { DashboardSection } from '../components/DashboardSection';
import { FeaturesSection } from '../components/FeaturesSection';
import { HeroSection } from '../components/HeroSection';
import { HowItWorksSection } from '../components/HowItWorksSection';
import { Navbar } from '../components/Navbar';
import { signOutUser, subscribeToAuthState } from '../services/firebase';

export function HomePage() {
  const [signInOpen, setSignInOpen] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToAuthState((nextUser) => {
      setUser(nextUser);
    });
    return unsubscribe;
  }, []);

  return (
    <div className="min-h-screen bg-[#0B1020] text-white">
      <Navbar
        user={user}
        onOpenSignIn={() => setSignInOpen(true)}
        onSignOut={() => void signOutUser()}
      />

      <main>
        <HeroSection />
        <DashboardSection userName={user?.displayName || user?.email || null} />
        <FeaturesSection />
        <HowItWorksSection />
        <CtaAndFooter />
      </main>

      <AuthModal open={signInOpen} onClose={() => setSignInOpen(false)} />
    </div>
  );
}
