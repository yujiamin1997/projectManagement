// 状态管理 - 项目管理状态
import { create } from 'zustand';
import { Project } from '../services/projectService';

interface ProjectState {
  projects: Project[];
  currentProject: Project | null;
  isLoading: boolean;
  error: string | null;
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

interface ProjectActions {
  setProjects: (projects: Project[]) => void;
  setCurrentProject: (project: Project | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setPagination: (pagination: ProjectState['pagination']) => void;
  addProject: (project: Project) => void;
  updateProject: (project: Project) => void;
  removeProject: (projectId: number) => void;
  clearError: () => void;
}

export const useProjectStore = create<ProjectState & ProjectActions>((set, get) => ({
  // 状态
  projects: [],
  currentProject: null,
  isLoading: false,
  error: null,
  pagination: {
    page: 1,
    limit: 10,
    total: 0,
    pages: 0,
  },

  // 操作
  setProjects: (projects) => set({ projects }),
  setCurrentProject: (currentProject) => set({ currentProject }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  setPagination: (pagination) => set({ pagination }),

  addProject: (project) => {
    const { projects } = get();
    set({ projects: [project, ...projects] });
  },

  updateProject: (updatedProject) => {
    const { projects } = get();
    set({
      projects: projects.map((project) =>
        project.id === updatedProject.id ? updatedProject : project
      ),
    });
  },

  removeProject: (projectId) => {
    const { projects } = get();
    set({
      projects: projects.filter((project) => project.id !== projectId),
    });
  },

  clearError: () => set({ error: null }),
}));
