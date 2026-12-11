# Project rules
- Game logic lives in src/game (engine.ts canvas engine, progress.ts upgrades/rewards); UI screens in src/components/GalaxyFighter.tsx. Why: keep simulation independent of React.
- Player progress (coins, unlocked levels, upgrades) is saved in localStorage; no backend. Why: single-player game with no accounts.