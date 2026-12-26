/** Keeps the plan line fresh without a hitch: a few steps of the copied room are played in every frame. */
import { beginPlan, playPlanAhead, planWords } from '../rules/plan-shows-who-slides-off.js';

const STEPS_A_FRAME = 15;
const REST = 0.12;

export class ThinkingAhead {
  constructor() {
    this.words = '';
    this.last = null;
    this.plan = null;
    this.rest = 0;
  }

  /** Plays the running plan a little further, and starts a new one when it is done. */
  think(room, aimX, aimZ, dt) {
    this.rest -= dt;
    if (!this.plan) {
      if (this.rest > 0) return this.words;
      this.plan = beginPlan(room, aimX, aimZ);
      if (!this.plan) {
        this.words = '';
        this.last = null;
        this.rest = REST;
        return this.words;
      }
    }
    playPlanAhead(this.plan, STEPS_A_FRAME);
    if (this.plan.done) {
      this.words = planWords(this.plan);
      this.last = this.plan;
      this.plan = null;
      this.rest = REST;
    }
    return this.words;
  }

  /** Finishes a plan at once, for a still picture. */
  now(room, aimX, aimZ) {
    const plan = beginPlan(room, aimX, aimZ);
    if (!plan) return '';
    playPlanAhead(plan, 1000);
    this.last = plan;
    this.words = planWords(plan);
    return this.words;
  }
}
