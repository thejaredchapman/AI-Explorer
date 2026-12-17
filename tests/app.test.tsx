// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import App from '../src/App.tsx';
import FrontierLab from '../src/components/FrontierLab.tsx';
import LearningGames from '../src/components/LearningGames.tsx';
import { GameProvider, useGame } from '../src/context/GameContext.tsx';
import Level1 from '../src/components/Level1_ConceptCards.tsx';
import Level2 from '../src/components/Level2_SortChallenge.tsx';
import Level3 from '../src/components/Level3_FlowBuilder.tsx';
import Level4 from '../src/components/Level4_ScenarioMatch.tsx';
import Level5 from '../src/components/Level5_ArchitectureLab.tsx';
import Level6 from '../src/components/Level6_ProtocolSim.tsx';
import Level7 from '../src/components/Level7_BossQuiz.tsx';
import ResultsScreen from '../src/components/ResultsScreen.tsx';
import pack from '../src/data/frontierLabs.json';
import { SECTIONS } from '../src/data/sections.ts';

// jsdom lacks these browser APIs, which the page and framer-motion use.
beforeAll(() => {
  class Observer { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } }
  vi.stubGlobal('IntersectionObserver', Observer);
  vi.stubGlobal('ResizeObserver', Observer);
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: false, media: query, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
  window.scrollTo = () => {};
  // Node 25 ships its own `localStorage` global that shadows jsdom's and has no methods here.
  const store = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, String(v)),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
  });
  Element.prototype.scrollIntoView = () => {};
});
afterEach(() => { cleanup(); localStorage.clear(); });

describe('App', () => {
  it('renders every section', () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { container } = render(<App />);
    for (const { id } of SECTIONS) expect(container.querySelector(`#${id}`), id).not.toBeNull();
    errors.mockRestore();
  });
});

describe('frontier labs', () => {
  it.each(pack.providers.map((p) => p.id))('opens every tab for %s', (id) => {
    render(<FrontierLab pack={pack} providerId={id} />);
    for (const tab of screen.getAllByRole('tab')) {
      act(() => { fireEvent.click(tab); });
      expect(tab.getAttribute('aria-selected')).toBe('true');
    }
  });
});

describe('games', () => {
  it.each([Level1, Level2, Level3, Level4, Level5, Level6, Level7, ResultsScreen, LearningGames])('renders %o', (Level) => {
    const { container } = render(<GameProvider><Level /></GameProvider>);
    expect(container.textContent).not.toBe('');
  });

  it('tracks XP and streaks in the game context', () => {
    function Probe() {
      const { state, addXP, wrongAnswer } = useGame();
      return (
        <>
          <output>{`${state.xp}/${state.streak}/${state.levelScores[1] ?? 0}`}</output>
          <button onClick={() => addXP(10, 1)}>right</button>
          <button onClick={wrongAnswer}>wrong</button>
        </>
      );
    }
    render(<GameProvider><Probe /></GameProvider>);
    fireEvent.click(screen.getByText('right'));
    fireEvent.click(screen.getByText('right'));
    fireEvent.click(screen.getByText('wrong'));
    expect(screen.getByRole('status').textContent).toBe('20/0/20');
  });
});
