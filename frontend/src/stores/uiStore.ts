import { create } from 'zustand';

type ModalType = 'addCourse' | 'createPlan' | 'editProfile' | 'courseDetail' | 'optimizer' | 'addSemester' | null;

interface UIState {
  sidebarOpen: boolean;
  activeModal: ModalType;
  modalData: Record<string, unknown>;

  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  openModal: (modal: ModalType, data?: Record<string, unknown>) => void;
  closeModal: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  sidebarOpen: true,
  activeModal: null,
  modalData: {},

  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),

  setSidebarOpen: (open: boolean) => set({ sidebarOpen: open }),

  openModal: (modal: ModalType, data: Record<string, unknown> = {}) =>
    set({ activeModal: modal, modalData: data }),

  closeModal: () => set({ activeModal: null, modalData: {} }),
}));
