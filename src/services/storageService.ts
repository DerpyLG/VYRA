import { Project, BrandKit, Template } from '../types/editor';
import { INITIAL_TEMPLATES } from '../constants/templates';

const PROJECTS_KEY = 'vyra_projects_index';
const PROJECT_PREFIX = 'vyra_proj_';
const BRAND_KIT_KEY = 'vyra_brand_kit';
const TEMPLATES_KEY = 'vyra_custom_templates';

export const storageService = {
  // Get all projects metadata
  getAllProjects(): Project[] {
    try {
      const indexStr = localStorage.getItem(PROJECTS_KEY);
      if (!indexStr) return [];
      const projectIds: string[] = JSON.parse(indexStr);
      const projects: Project[] = [];
      for (const id of projectIds) {
        const pStr = localStorage.getItem(PROJECT_PREFIX + id);
        if (pStr) {
          try {
            projects.push(JSON.parse(pStr));
          } catch {
            // Ignore corrupted single project
          }
        }
      }
      return projects.sort((a, b) => b.updatedAt - a.updatedAt);
    } catch (e) {
      console.error('Error fetching projects from storage:', e);
      return [];
    }
  },

  // Save a project
  saveProject(project: Project): void {
    try {
      const updated = { ...project, updatedAt: Date.now() };
      localStorage.setItem(PROJECT_PREFIX + project.id, JSON.stringify(updated));

      // Update index
      const indexStr = localStorage.getItem(PROJECTS_KEY);
      const projectIds: string[] = indexStr ? JSON.parse(indexStr) : [];
      if (!projectIds.includes(project.id)) {
        projectIds.unshift(project.id);
        localStorage.setItem(PROJECTS_KEY, JSON.stringify(projectIds));
      }
    } catch (e) {
      console.error('Failed to save project:', e);
    }
  },

  // Get project by ID
  getProject(id: string): Project | null {
    try {
      const pStr = localStorage.getItem(PROJECT_PREFIX + id);
      return pStr ? JSON.parse(pStr) : null;
    } catch (e) {
      console.error('Error loading project:', e);
      return null;
    }
  },

  // Delete project
  deleteProject(id: string): void {
    try {
      localStorage.removeItem(PROJECT_PREFIX + id);
      const indexStr = localStorage.getItem(PROJECTS_KEY);
      if (indexStr) {
        const projectIds: string[] = JSON.parse(indexStr);
        const filtered = projectIds.filter((pid) => pid !== id);
        localStorage.setItem(PROJECTS_KEY, JSON.stringify(filtered));
      }
    } catch (e) {
      console.error('Error deleting project:', e);
    }
  },

  // Brand Kit
  getBrandKit(): BrandKit {
    try {
      const bk = localStorage.getItem(BRAND_KIT_KEY);
      if (bk) return JSON.parse(bk);
    } catch {
      // fallback
    }
    return {
      colors: ['#8B5CF6', '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#EC4899', '#FFFFFF', '#0F0F12'],
      fonts: {
        heading: 'Bebas Neue',
        subheading: 'Montserrat',
        body: 'Inter',
      },
      logos: [],
    };
  },

  saveBrandKit(brandKit: BrandKit): void {
    try {
      localStorage.setItem(BRAND_KIT_KEY, JSON.stringify(brandKit));
    } catch (e) {
      console.error('Error saving brand kit:', e);
    }
  },

  // Templates
  getAllTemplates(): Template[] {
    try {
      const customStr = localStorage.getItem(TEMPLATES_KEY);
      const customTemplates: Template[] = customStr ? JSON.parse(customStr) : [];
      return [...INITIAL_TEMPLATES, ...customTemplates];
    } catch {
      return INITIAL_TEMPLATES;
    }
  },

  saveCustomTemplate(template: Template): void {
    try {
      const customStr = localStorage.getItem(TEMPLATES_KEY);
      const customTemplates: Template[] = customStr ? JSON.parse(customStr) : [];
      customTemplates.unshift(template);
      localStorage.setItem(TEMPLATES_KEY, JSON.stringify(customTemplates));
    } catch (e) {
      console.error('Failed to save template:', e);
    }
  },
};

