import { create } from 'zustand';
import { Project } from '../types/editor';
import { storageService } from '../services/storageService';

interface ProjectState {
  projects: Project[];
  activeProjectId: string | null;
  searchQuery: string;
  isDashboardOpen: boolean;

  // Actions
  loadProjects: () => void;
  createNewProject: (name: string, width: number, height: number, backgroundColor?: string) => Project;
  duplicateProject: (id: string) => void;
  deleteProject: (id: string) => void;
  setSearchQuery: (query: string) => void;
  openDashboard: () => void;
  closeDashboard: () => void;
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  projects: [],
  activeProjectId: null,
  searchQuery: '',
  isDashboardOpen: true,

  loadProjects: () => {
    const list = storageService.getAllProjects();
    set({ projects: list });
  },

  createNewProject: (name, width, height, backgroundColor = '#0F0F14') => {
    const newProject: Project = {
      id: 'proj_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
      name: name || 'Untitled Design',
      width,
      height,
      backgroundColor,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      elements: [],
    };
    storageService.saveProject(newProject);
    get().loadProjects();
    set({ activeProjectId: newProject.id, isDashboardOpen: false });
    return newProject;
  },

  duplicateProject: (id) => {
    const proj = storageService.getProject(id);
    if (!proj) return;

    const copy: Project = {
      ...proj,
      id: 'proj_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
      name: `${proj.name} (Copy)`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    storageService.saveProject(copy);
    get().loadProjects();
  },

  deleteProject: (id) => {
    storageService.deleteProject(id);
    get().loadProjects();
  },

  setSearchQuery: (query) => set({ searchQuery: query }),
  openDashboard: () => {
    get().loadProjects();
    set({ isDashboardOpen: true });
  },
  closeDashboard: () => set({ isDashboardOpen: false }),
}));

