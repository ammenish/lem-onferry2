import { create } from 'zustand';

export type WallName = 'back' | 'left' | 'right' | 'ceiling' | 'floor';
export type Phase = 'intro' | 'floating' | 'entering' | 'inside' | 'exiting';
export type Theme = 'dark' | 'light';

interface StoreState {
    phase: Phase;
    activeWall: WallName;
    isRotating: boolean;
    theme: Theme;
    setPhase: (phase: Phase) => void;
    setActiveWall: (wall: WallName) => void;
    setIsRotating: (rotating: boolean) => void;
    toggleTheme: () => void;
    setTheme: (theme: Theme) => void;
}

export const useStore = create<StoreState>((set) => ({
    phase: 'intro',
    activeWall: 'back',
    isRotating: false,
    theme: 'light',
    setPhase: (phase) => set({ phase }),
    setActiveWall: (wall) => set({ activeWall: wall }),
    setIsRotating: (rotating) => set({ isRotating: rotating }),
    toggleTheme: () =>
        set((state) => {
            const newTheme = state.theme === 'dark' ? 'light' : 'dark';
            document.documentElement.setAttribute('data-theme', newTheme);
            return { theme: newTheme };
        }),
    setTheme: (theme) => {
        document.documentElement.setAttribute('data-theme', theme);
        set({ theme });
    },
}));

// Wall rotation mapping (CSS rotations to bring each wall to face the camera)
export const WALL_ROTATIONS: Record<WallName, { rx: number; ry: number }> = {
    back: { rx: 0, ry: 0 },
    left: { rx: 0, ry: 90 },
    right: { rx: 0, ry: -90 },
    ceiling: { rx: -90, ry: 0 },
    floor: { rx: 90, ry: 0 },
};

// Wall chapter info
export const WALL_INFO: Record<WallName, { chapter: string; title: string; number: string }> = {
    back: { chapter: 'I', title: 'Home', number: '01' },
    left: { chapter: 'II', title: 'Skills', number: '02' },
    right: { chapter: 'IV', title: 'Projects', number: '03' },
    ceiling: { chapter: 'III', title: 'Side Quests', number: '04' },
    floor: { chapter: 'V', title: 'Contact', number: '05' },
};

// Adjacent wall navigation — used for arrow key and click navigation
// Each wall maps which direction leads where
export const ADJACENT_WALLS: Record<WallName, { left?: WallName; right?: WallName; up?: WallName; down?: WallName }> = {
    back: { left: 'left', right: 'right', up: 'ceiling', down: 'floor' },
    left: { left: undefined, right: 'back', up: 'ceiling', down: 'floor' },
    right: { left: 'back', right: undefined, up: 'ceiling', down: 'floor' },
    ceiling: { left: 'left', right: 'right', up: undefined, down: 'back' },
    floor: { left: 'left', right: 'right', up: 'back', down: undefined },
};
