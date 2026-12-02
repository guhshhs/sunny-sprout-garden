// The screenshot scenes behind ?shot=start|play|end. Each stages the real game
// state through the world's own rules (stageDemoGarden plants, waters and
// grows beds with the same code the player uses), so the frame is what a real
// thriving garden looks like and the same seed always gives the same frame.
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/**
 * Set `world` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world, seed) {
  world.reset();
  world.stageDemoGarden();
  if (name === 'play' && seed === 7) {
    // A second play scene in Summer, so the extra screenshot is genuinely different.
    world.state.seasonIndex = 1; world.state.day = 11; world.state.weather = 'cloudy';
    world.state.tiles[0].stage = 3; world.state.tiles[5].stage = 4;
    world.state.tiles[10].stage = 4; world.state.tiles[23].stage = 2;
    world.state.message = 'Summer! Water often — crops grow fast.';
  }
  if (name === 'end') {
    world.state.harvestedTotal = 48;
    world.state.earnedTotal = 342;
    world.state.level = 8;
    return { screen: SCREEN_OVER, best: 48 };
  }
  if (name === 'play') return { screen: SCREEN_PLAY, best: 24 };
  return { screen: SCREEN_TITLE, best: 24 };
}
