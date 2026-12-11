import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { getActiveProductsCached } from '../services/productsService';
import {
  ensureProjectsSeeded,
  prefetchProjectAssets,
  readCachedProjects,
  subscribeToActiveProjects,
} from '../services/projectsService';
import { SEED_PROJECTS, type PortfolioProject } from '../types/project';

interface ProjectsContextValue {
  projects: PortfolioProject[];
  loading: boolean;
  syncing: boolean;
  prefetchProject: (slug: string) => void;
}

const ProjectsContext = createContext<ProjectsContextValue>({
  projects: SEED_PROJECTS,
  loading: false,
  syncing: false,
  prefetchProject: () => {},
});

export function ProjectsProvider({ children }: { children: ReactNode }) {
  // Synchronously hydrate from memory/localStorage cache, or fall back to built-in SEED_PROJECTS
  // immediately so Home and `/project/:slug` render real content on frame 1 (zero full-page spinner).
  const [projects, setProjects] = useState<PortfolioProject[]>(
    () => readCachedProjects() ?? SEED_PROJECTS
  );
  const [syncing, setSyncing] = useState<boolean>(true);
  const projectsRef = useRef<PortfolioProject[]>(projects);
  projectsRef.current = projects;

  useEffect(() => {
    let active = true;
    let seedTriggered = false;

    const syncFallbackTimer = window.setTimeout(() => {
      if (active) {
        setSyncing(false);
      }
    }, 3500);

    const unsubscribe = subscribeToActiveProjects(
      (liveProjects) => {
        if (!active) return;

        if (liveProjects.length > 0) {
          window.clearTimeout(syncFallbackTimer);
          setProjects(liveProjects);
          setSyncing(false);
          return;
        }

        // Only run one-time seeding if Firestore genuinely has 0 active projects (avoids 6 extra getDocs on every load).
        if (!seedTriggered) {
          seedTriggered = true;
          void ensureProjectsSeeded().then((seededOk) => {
            if (!active) return;
            if (!seededOk) {
              window.clearTimeout(syncFallbackTimer);
              setSyncing(false);
            }
          });
        } else {
          window.clearTimeout(syncFallbackTimer);
          setSyncing(false);
        }
      },
      () => {
        if (!active) return;
        window.clearTimeout(syncFallbackTimer);
        setSyncing(false);
      }
    );

    return () => {
      active = false;
      window.clearTimeout(syncFallbackTimer);
      unsubscribe();
    };
  }, []);

  const prefetchProject = useCallback((slug: string) => {
    const match = projectsRef.current.find((item) => item.slug === slug);
    if (match) {
      prefetchProjectAssets(match);
    }
    // Warm active Store products list in background so "See in Store" check is instant on click.
    void getActiveProductsCached();
  }, []);

  return (
    <ProjectsContext.Provider
      value={{
        projects,
        loading: false,
        syncing,
        prefetchProject,
      }}
    >
      {children}
    </ProjectsContext.Provider>
  );
}

export function useProjects(): ProjectsContextValue {
  return useContext(ProjectsContext);
}
