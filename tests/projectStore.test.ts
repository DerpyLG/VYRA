import { describe, it, expect, beforeEach } from 'vitest';
import { useProjectStore } from '../src/stores/projectStore';
import { storageService } from '../src/services/storageService';

describe('Project Store & Persistence', () => {
  beforeEach(() => {
    localStorage.clear();
    useProjectStore.setState({ projects: [], activeProjectId: null });
  });

  it('AC-02 & AC-03: creates, persists, duplicates, and deletes projects', () => {
    const store = useProjectStore.getState();

    // 1. Create project
    const proj = store.createNewProject('Test Design', 1280, 720, '#000000');
    expect(proj.name).toBe('Test Design');
    expect(proj.width).toBe(1280);
    expect(proj.height).toBe(720);

    // Verify persisted
    const loaded = storageService.getProject(proj.id);
    expect(loaded).not.toBeNull();
    expect(loaded?.name).toBe('Test Design');

    // 2. Duplicate project
    store.duplicateProject(proj.id);
    const all = storageService.getAllProjects();
    expect(all.length).toBe(2);
    expect(all.some((p) => p.name.includes('(Copy)'))).toBe(true);

    // 3. Delete project
    store.deleteProject(proj.id);
    expect(storageService.getProject(proj.id)).toBeNull();
  });
});

