import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  subscribeToServiceStatuses,
  subscribeToStatusIncidents,
} from '../services/statusService';
import {
  computeAggregateStatus,
  DEFAULT_OWN_SERVICES,
  type AggregateSystemStatus,
  type ServiceStatusRecord,
  type StatusIncident,
} from '../types/status';
import { useProjects } from './ProjectsContext';

interface StatusContextValue {
  services: ServiceStatusRecord[];
  incidents: StatusIncident[];
  aggregateStatus: AggregateSystemStatus;
  loading: boolean;
}

const StatusContext = createContext<StatusContextValue | null>(null);

export function StatusProvider({ children }: { children: ReactNode }) {
  const { projects } = useProjects();
  const [rawServices, setRawServices] = useState<ServiceStatusRecord[]>(() =>
    DEFAULT_OWN_SERVICES.map((s) => ({ ...s }))
  );
  const [incidents, setIncidents] = useState<StatusIncident[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let servicesLoaded = false;
    let incidentsLoaded = false;
    const checkDone = () => {
      if (servicesLoaded && incidentsLoaded) setLoading(false);
    };

    const unsubServices = subscribeToServiceStatuses(
      (list) => {
        setRawServices(list);
        servicesLoaded = true;
        checkDone();
      },
      () => {
        servicesLoaded = true;
        checkDone();
      }
    );

    const unsubIncidents = subscribeToStatusIncidents(
      (list) => {
        setIncidents(list);
        incidentsLoaded = true;
        checkDone();
      },
      () => {
        incidentsLoaded = true;
        checkDone();
      }
    );

    return () => {
      unsubServices();
      unsubIncidents();
    };
  }, []);

  const services = useMemo(() => {
    const projectUrlMap = new Map<string, string>();
    for (const p of projects) {
      if (p.liveUrl && p.liveUrl.trim()) {
        projectUrlMap.set(p.slug.toLowerCase(), p.liveUrl.trim());
      }
    }
    return rawServices.map((svc) => ({
      ...svc,
      liveUrl: svc.liveUrl || projectUrlMap.get(svc.id.toLowerCase()) || '',
    }));
  }, [rawServices, projects]);

  const aggregateStatus = useMemo(() => computeAggregateStatus(services), [services]);

  const value = useMemo(
    () => ({ services, incidents, aggregateStatus, loading }),
    [services, incidents, aggregateStatus, loading]
  );

  return <StatusContext.Provider value={value}>{children}</StatusContext.Provider>;
}

export function useSystemStatus(): StatusContextValue {
  const ctx = useContext(StatusContext);
  if (!ctx) {
    throw new Error('useSystemStatus must be used inside StatusProvider');
  }
  return ctx;
}
