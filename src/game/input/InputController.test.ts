import { describe, expect, it } from 'vitest';
import {
  ARR_TICKS,
  DAS_TICKS,
  InputController,
  SOFT_DROP_INITIAL_DELAY_TICKS,
  SOFT_DROP_REPEAT_TICKS,
  type InputAction,
} from './InputController';

describe('InputController', () => {
  it('fires immediately, then follows deterministic DAS and ARR ticks', () => {
    const actions: InputAction[] = [];
    const input = new InputController((action) => actions.push(action), null);
    input.press('left');
    for (let tick = 1; tick < DAS_TICKS; tick += 1) input.step();
    expect(actions).toEqual(['left']);
    input.step();
    expect(actions).toEqual(['left', 'left']);
    for (let tick = 0; tick < ARR_TICKS; tick += 1) input.step();
    expect(actions).toEqual(['left', 'left', 'left']);
  });

  it('gives horizontal priority to the most recently pressed direction', () => {
    const actions: InputAction[] = [];
    const input = new InputController((action) => actions.push(action), null);
    input.press('left');
    input.press('right');
    expect(actions).toEqual(['left', 'right']);
    input.release('right');
    expect(actions).toEqual(['left', 'right', 'left']);
  });

  it('soft drops immediately, pauses briefly, then repeats every simulation tick until release', () => {
    const actions: InputAction[] = [];
    const input = new InputController((action) => actions.push(action), null);
    input.press('soft-drop');
    expect(actions).toEqual(['soft-drop']);

    for (let tick = 1; tick < SOFT_DROP_INITIAL_DELAY_TICKS; tick += 1) input.step();
    expect(actions).toEqual(['soft-drop']);

    input.step();
    expect(actions).toEqual(['soft-drop', 'soft-drop']);
    for (let tick = 0; tick < SOFT_DROP_REPEAT_TICKS * 3; tick += 1) input.step();
    expect(actions.filter((action) => action === 'soft-drop')).toHaveLength(5);

    input.release('soft-drop');
    for (let tick = 0; tick < SOFT_DROP_INITIAL_DELAY_TICKS + 3; tick += 1) input.step();
    expect(actions.filter((action) => action === 'soft-drop')).toHaveLength(5);
  });

  it('clears held input and requests suspension on window blur', () => {
    const actions: InputAction[] = [];
    const target = new EventTarget() as Window;
    let suspensions = 0;
    const input = new InputController((action) => actions.push(action), target, () => { suspensions += 1; });
    input.press('left');
    target.dispatchEvent(new Event('blur'));
    for (let tick = 0; tick < DAS_TICKS + ARR_TICKS; tick += 1) input.step();
    expect(actions).toEqual(['left']);
    expect(suspensions).toBe(1);
    input.destroy();
  });

  it('maps ArrowUp to the visible clockwise rotation action', () => {
    const actions: InputAction[] = [];
    const target = new EventTarget() as Window;
    const input = new InputController((action) => actions.push(action), target);
    const event = new Event('keydown') as KeyboardEvent;
    Object.defineProperty(event, 'code', { value: 'ArrowUp' });
    target.dispatchEvent(event);
    expect(actions).toEqual(['rotate-cw']);
    input.destroy();
  });

  it('leaves S available for the page-level settings shortcut', () => {
    const actions: InputAction[] = [];
    const target = new EventTarget() as Window;
    const input = new InputController((action) => actions.push(action), target);
    const event = new Event('keydown') as KeyboardEvent;
    Object.defineProperty(event, 'code', { value: 'KeyS' });
    target.dispatchEvent(event);
    expect(actions).toEqual([]);
    input.destroy();
  });

  it('leaves Z, B, and Escape to the React-owned confirmation and return controls', () => {
    const actions: InputAction[] = [];
    const target = new EventTarget() as Window;
    const input = new InputController((action) => actions.push(action), target);
    for (const code of ['KeyZ', 'KeyB', 'Escape']) {
      const event = new Event('keydown') as KeyboardEvent;
      Object.defineProperty(event, 'code', { value: code });
      target.dispatchEvent(event);
    }
    expect(actions).toEqual([]);
    input.destroy();
  });

  it('maps P to the visible pause action while leaving R to the page-level confirmation flow', () => {
    const actions: InputAction[] = [];
    const target = new EventTarget() as Window;
    const input = new InputController((action) => actions.push(action), target);
    const pause = new Event('keydown') as KeyboardEvent;
    Object.defineProperty(pause, 'code', { value: 'KeyP' });
    target.dispatchEvent(pause);
    const restart = new Event('keydown') as KeyboardEvent;
    Object.defineProperty(restart, 'code', { value: 'KeyR' });
    target.dispatchEvent(restart);
    expect(actions).toEqual(['pause']);
    input.destroy();
  });

  it('does not hijack modifier shortcuts, form controls, or keys while disabled', () => {
    const actions: InputAction[] = [];
    const target = new EventTarget() as Window;
    const input = new InputController((action) => actions.push(action), target);

    const ctrlP = new Event('keydown', { cancelable: true }) as KeyboardEvent;
    Object.defineProperty(ctrlP, 'code', { value: 'KeyP' });
    Object.defineProperty(ctrlP, 'ctrlKey', { value: true });
    target.dispatchEvent(ctrlP);
    expect(ctrlP.defaultPrevented).toBe(false);

    const sliderArrow = new Event('keydown', { cancelable: true }) as KeyboardEvent;
    Object.defineProperty(sliderArrow, 'code', { value: 'ArrowLeft' });
    Object.defineProperty(sliderArrow, 'target', { value: { tagName: 'INPUT' } });
    target.dispatchEvent(sliderArrow);
    expect(sliderArrow.defaultPrevented).toBe(false);

    input.setEnabled(false);
    const disabledSpace = new Event('keydown', { cancelable: true }) as KeyboardEvent;
    Object.defineProperty(disabledSpace, 'code', { value: 'Space' });
    target.dispatchEvent(disabledSpace);
    expect(disabledSpace.defaultPrevented).toBe(false);

    expect(actions).toEqual([]);
    input.destroy();
  });

  it('still releases held movement keys when released with a modifier key or changed focus target', () => {
    const actions: InputAction[] = [];
    const target = new EventTarget() as Window;
    const input = new InputController((action) => actions.push(action), target);

    const pressLeft = new Event('keydown', { cancelable: true }) as KeyboardEvent;
    Object.defineProperty(pressLeft, 'code', { value: 'ArrowLeft' });
    target.dispatchEvent(pressLeft);
    expect(actions).toEqual(['left']);

    const releaseWithCtrl = new Event('keyup', { cancelable: true }) as KeyboardEvent;
    Object.defineProperty(releaseWithCtrl, 'code', { value: 'ArrowLeft' });
    Object.defineProperty(releaseWithCtrl, 'ctrlKey', { value: true });
    target.dispatchEvent(releaseWithCtrl);
    expect(releaseWithCtrl.defaultPrevented).toBe(false);

    for (let tick = 0; tick < DAS_TICKS + ARR_TICKS * 3; tick += 1) input.step();
    expect(actions).toEqual(['left']);

    const pressRight = new Event('keydown', { cancelable: true }) as KeyboardEvent;
    Object.defineProperty(pressRight, 'code', { value: 'ArrowRight' });
    target.dispatchEvent(pressRight);
    expect(actions).toEqual(['left', 'right']);

    const releaseOnInput = new Event('keyup', { cancelable: true }) as KeyboardEvent;
    Object.defineProperty(releaseOnInput, 'code', { value: 'ArrowRight' });
    Object.defineProperty(releaseOnInput, 'target', { value: { tagName: 'INPUT' } });
    target.dispatchEvent(releaseOnInput);
    expect(releaseOnInput.defaultPrevented).toBe(false);

    for (let tick = 0; tick < DAS_TICKS + ARR_TICKS * 3; tick += 1) input.step();
    expect(actions).toEqual(['left', 'right']);

    input.destroy();
  });
});
