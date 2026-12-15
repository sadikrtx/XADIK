import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

interface DemoBookingContextValue {
  isOpen: boolean;
  initialProduct: string;
  openDemoModal: (productName?: string) => void;
  closeDemoModal: () => void;
}

const DemoBookingContext = createContext<DemoBookingContextValue | null>(null);

export function DemoBookingProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [initialProduct, setInitialProduct] = useState('');

  const openDemoModal = useCallback((productName?: string) => {
    setInitialProduct((productName || '').trim());
    setIsOpen(true);
  }, []);

  const closeDemoModal = useCallback(() => {
    setIsOpen(false);
  }, []);

  const value = useMemo(
    () => ({ isOpen, initialProduct, openDemoModal, closeDemoModal }),
    [isOpen, initialProduct, openDemoModal, closeDemoModal]
  );

  return (
    <DemoBookingContext.Provider value={value}>
      {children}
    </DemoBookingContext.Provider>
  );
}

export function useDemoBooking(): DemoBookingContextValue {
  const ctx = useContext(DemoBookingContext);
  if (!ctx) {
    throw new Error('useDemoBooking must be used inside DemoBookingProvider');
  }
  return ctx;
}
