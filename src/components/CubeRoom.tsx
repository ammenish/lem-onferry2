import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useStore, WALL_ROTATIONS, WALL_INFO, ADJACENT_WALLS, type WallName } from '../store';
import { SFX } from '../sounds';
import { WallCover } from '../walls/WallCover';
import { WallSkills } from '../walls/WallSkills';
import { WallProjects } from '../walls/WallProjects';
import { WallSideQuests } from '../walls/WallSideQuests';
import { WallContact } from '../walls/WallContact';
import './CubeRoom.css';

// Which wall each face represents
const FACE_WALL_MAP: Record<string, WallName> = {
    'room-back': 'back',
    'room-left': 'left',
    'room-right': 'right',
    'room-ceiling': 'ceiling',
    'room-floor': 'floor',
};

export function CubeRoom() {
    const activeWall = useStore((s) => s.activeWall);
    const isRotating = useStore((s) => s.isRotating);
    const setActiveWall = useStore((s) => s.setActiveWall);
    const setIsRotating = useStore((s) => s.setIsRotating);
    const setPhase = useStore((s) => s.setPhase);
    const theme = useStore((s) => s.theme);
    const toggleTheme = useStore((s) => s.toggleTheme);
    const [hoveredFace, setHoveredFace] = useState<string | null>(null);

    // Touch/swipe state
    const touchStartRef = useRef<{ x: number; y: number } | null>(null);
    const touchScrolledRef = useRef(false);

    const { rx, ry } = WALL_ROTATIONS[activeWall];
    const wallInfo = WALL_INFO[activeWall];

    const navigateTo = useCallback(
        (wall: WallName) => {
            if (isRotating || wall === activeWall) return;
            SFX.rotate();
            setIsRotating(true);
            setActiveWall(wall);
            setTimeout(() => setIsRotating(false), 800);
        },
        [isRotating, activeWall, setActiveWall, setIsRotating]
    );

    // Arrow key navigation
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            const adjacents = ADJACENT_WALLS[activeWall];
            let targetWall: WallName | undefined;

            switch (e.key) {
                case 'ArrowLeft':
                    targetWall = adjacents.left;
                    break;
                case 'ArrowRight':
                    targetWall = adjacents.right;
                    break;
                case 'ArrowUp':
                    targetWall = adjacents.up;
                    break;
                case 'ArrowDown':
                    targetWall = adjacents.down;
                    break;
                case 'Escape':
                    SFX.exit();
                    setPhase('floating');
                    return;
                default:
                    return;
            }

            e.preventDefault();
            if (targetWall) {
                navigateTo(targetWall);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [activeWall, navigateTo, setPhase]);

    // Swipe navigation for mobile
    useEffect(() => {
        const SWIPE_THRESHOLD = 50;

        const handleTouchStart = (e: TouchEvent) => {
            const touch = e.touches[0];
            touchStartRef.current = { x: touch.clientX, y: touch.clientY };
            touchScrolledRef.current = false;
        };

        const handleTouchMove = (_e: TouchEvent) => {
            // If user is scrolling content vertically, mark it
            if (touchStartRef.current) {
                touchScrolledRef.current = true;
            }
        };

        const handleTouchEnd = (e: TouchEvent) => {
            if (!touchStartRef.current) return;
            const touch = e.changedTouches[0];
            const dx = touch.clientX - touchStartRef.current.x;
            const dy = touch.clientY - touchStartRef.current.y;
            const absDx = Math.abs(dx);
            const absDy = Math.abs(dy);

            touchStartRef.current = null;

            // Need a clear directional swipe (not just a tap)
            if (Math.max(absDx, absDy) < SWIPE_THRESHOLD) return;

            const adjacents = ADJACENT_WALLS[activeWall];
            let targetWall: WallName | undefined;

            if (absDx > absDy) {
                // Horizontal swipe — swipe LEFT means go RIGHT, swipe RIGHT means go LEFT
                targetWall = dx < 0 ? adjacents.right : adjacents.left;
            } else {
                // Vertical swipe — swipe UP means go DOWN, swipe DOWN means go UP
                targetWall = dy < 0 ? adjacents.up : adjacents.down;
            }

            if (targetWall) {
                navigateTo(targetWall);
            }
        };

        window.addEventListener('touchstart', handleTouchStart, { passive: true });
        window.addEventListener('touchmove', handleTouchMove, { passive: true });
        window.addEventListener('touchend', handleTouchEnd, { passive: true });
        return () => {
            window.removeEventListener('touchstart', handleTouchStart);
            window.removeEventListener('touchmove', handleTouchMove);
            window.removeEventListener('touchend', handleTouchEnd);
        };
    }, [activeWall, navigateTo]);

    const handleFaceClick = (faceClass: string) => {
        const targetWall = FACE_WALL_MAP[faceClass];
        if (targetWall && targetWall !== activeWall) {
            navigateTo(targetWall);
        }
    };

    const handleExit = () => {
        SFX.exit();
        setPhase('floating');
    };

    const isActiveFace = (faceWall: WallName) => faceWall === activeWall;

    // Helper to build face class names
    const faceClassName = (faceKey: string, wall: WallName) => {
        const active = isActiveFace(wall);
        const hovered = hoveredFace === faceKey && !active;
        return [
            'room-face',
            faceKey,
            active ? 'active-face' : 'clickable-face',
            hovered ? 'face-hovered' : '',
        ].filter(Boolean).join(' ');
    };

    return (
        <motion.div
            className="room-scene"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
        >
            {/* Current Wall Label */}
            <div className="wall-label pixel-glow">
                <span className="label-chapter">{wallInfo.chapter}</span>
                <span className="label-divider">—</span>
                <span className="label-title">{wallInfo.title}</span>
            </div>

            {/* Exit Button */}
            <button className="exit-btn" onClick={handleExit} title="Exit to outside">
                [EXIT]
            </button>

            {/* Theme Toggle */}
            <button
                className="theme-toggle-room"
                onClick={() => {
                    SFX.click();
                    toggleTheme();
                }}
                title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            >
                {theme === 'dark' ? '☀' : '☾'}
            </button>

            {/* Arrow key hint (desktop) */}
            <div className="key-hint">
                <span className="key-arrow">←↑↓→</span> navigate
            </div>

            {/* Swipe hint (mobile) */}
            <div className="swipe-hint">
                <span className="swipe-icon">👆</span> swipe to navigate
            </div>

            {/* Mini-map navigation */}
            <div className="minimap">
                {(Object.keys(WALL_INFO) as WallName[]).map((wall) => (
                    <button
                        key={wall}
                        className={`minimap-btn ${wall === activeWall ? 'active' : ''}`}
                        onClick={() => navigateTo(wall)}
                        onMouseEnter={() => SFX.hover()}
                        title={WALL_INFO[wall].title}
                    >
                        {WALL_INFO[wall].number}
                    </button>
                ))}
            </div>

            {/* 3D Room Perspective */}
            <div className="room-perspective">
                <div
                    className="room-cube"
                    style={{
                        transform: `rotateX(${rx}deg) rotateY(${ry}deg)`,
                    }}
                >
                    {/* Back Wall — Home */}
                    <div
                        className={faceClassName('room-back', 'back')}
                        onClick={() => handleFaceClick('room-back')}
                        onMouseEnter={() => { if (!isActiveFace('back')) { setHoveredFace('room-back'); SFX.hover(); } }}
                        onMouseLeave={() => setHoveredFace(null)}
                    >
                        <div className="wall-content-scroll">
                            <WallCover />
                        </div>
                        {/* Only show overlay on NON-active faces */}
                        {!isActiveFace('back') && (
                            <div className="face-overlay">
                                <span className="face-overlay-label">HOME</span>
                            </div>
                        )}
                    </div>

                    {/* Left Wall — Skills */}
                    <div
                        className={faceClassName('room-left', 'left')}
                        onClick={() => handleFaceClick('room-left')}
                        onMouseEnter={() => { if (!isActiveFace('left')) { setHoveredFace('room-left'); SFX.hover(); } }}
                        onMouseLeave={() => setHoveredFace(null)}
                    >
                        <div className="wall-content-scroll">
                            <WallSkills />
                        </div>
                        {!isActiveFace('left') && (
                            <div className="face-overlay">
                                <span className="face-overlay-label">SKILLS</span>
                            </div>
                        )}
                    </div>

                    {/* Right Wall — Projects */}
                    <div
                        className={faceClassName('room-right', 'right')}
                        onClick={() => handleFaceClick('room-right')}
                        onMouseEnter={() => { if (!isActiveFace('right')) { setHoveredFace('room-right'); SFX.hover(); } }}
                        onMouseLeave={() => setHoveredFace(null)}
                    >
                        <div className="wall-content-scroll">
                            <WallProjects />
                        </div>
                        {!isActiveFace('right') && (
                            <div className="face-overlay">
                                <span className="face-overlay-label">PROJECTS</span>
                            </div>
                        )}
                    </div>

                    {/* Ceiling — Side Quests */}
                    <div
                        className={faceClassName('room-ceiling', 'ceiling')}
                        onClick={() => handleFaceClick('room-ceiling')}
                        onMouseEnter={() => { if (!isActiveFace('ceiling')) { setHoveredFace('room-ceiling'); SFX.hover(); } }}
                        onMouseLeave={() => setHoveredFace(null)}
                    >
                        <div className="wall-content-scroll">
                            <WallSideQuests />
                        </div>
                        {!isActiveFace('ceiling') && (
                            <div className="face-overlay">
                                <span className="face-overlay-label">SIDE QUESTS</span>
                            </div>
                        )}
                    </div>

                    {/* Floor — Contact */}
                    <div
                        className={faceClassName('room-floor', 'floor')}
                        onClick={() => handleFaceClick('room-floor')}
                        onMouseEnter={() => { if (!isActiveFace('floor')) { setHoveredFace('room-floor'); SFX.hover(); } }}
                        onMouseLeave={() => setHoveredFace(null)}
                    >
                        <div className="wall-content-scroll">
                            <WallContact />
                        </div>
                        {!isActiveFace('floor') && (
                            <div className="face-overlay">
                                <span className="face-overlay-label">CONTACT</span>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </motion.div>
    );
}
